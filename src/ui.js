/* Drawing and interaction. Reads the engine's state; never changes the rules. */
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const CFG = Engine.CFG, CASE = '📦', SLIP = '🧾', PERSON = '🧍';
  const MAXTOK = 30;
  let G = null, V = null, busy = false, timer = null, ANS = null;   // ANS: the wholesaler's latest answer
  const CAP = CFG.cellar;
  let MODE = 'plain';                                   // the scenario picked on the opening screen
  const wom = function () { return G ? G.mode === 'wom' : MODE === 'wom'; };
  const money = function (x) { return '£' + (Math.round(x * 100) / 100).toFixed(x % 1 ? 2 : 0); };

  /* Two tabs once a game has started: the game (whichever of its screens is current)
     and the learner's model, open from week 1 to the end. */
  let SCREEN = 'intro', TAB = 'game';
  function show(id) { SCREEN = id; render(); window.scrollTo(0, 0); }
  function render() {
    const inGame = SCREEN !== 'intro', cur = inGame && TAB === 'model' ? 'model' : SCREEN;
    ['intro', 'play', 'commit', 'results', 'model'].forEach(function (s) { $(s).hidden = s !== cur; });
    $('tabs').hidden = !inGame;
    $('tabGame').setAttribute('aria-selected', String(cur !== 'model'));
    $('tabModel').setAttribute('aria-selected', String(cur === 'model'));
    $('topStats').hidden = !inGame;
  }
  /* On a narrow screen the chain scrolls sideways: show the retailer's end. */
  function pubEnd() { const w = $('chainPlay').querySelector('.chainwrap'); if (w) w.scrollLeft = w.scrollWidth; }
  function tab(t) {
    if (TAB === t) return;
    TAB = t;
    if (t === 'model') { closeBubble(); Model.show(); }
    render(); window.scrollTo(0, 0);
    if (t === 'game') { if (SCREEN === 'play') pubEnd(); if (SCREEN === 'play' && !busy) $('order').focus({ preventScroll: true }); nextHint(); }
  }
  function speed() {
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    return reduce ? 0 : parseFloat($('speed').value);
  }
  const wait = function (ms) { return ms > 0 ? new Promise(function (r) { setTimeout(r, ms); }) : Promise.resolve(); };

  /* ---------- counts and faces ---------- */
  const TIMES = ' <b>× ';
  function cases(n) { return CASE + TIMES + n + '</b>'; }
  function orderFor(n) { return SLIP + CASE + TIMES + n + '</b>'; }
  const FACES = {
    ask: ['\u{1F642}', '\u{1F600}', '\u{1F60A}', '\u{1F603}'],      // on the way in
    glad: ['\u{1F60B}', '\u{1F604}', '\u{1F974}', '\u{1F60C}'],     // got a case
    late: ['\u{1F620}', '\u{1F61E}', '\u{1F622}', '\u{1F641}']      // left without one: still waiting, or turned away
  };
  /* Up to three different faces, then the number. The faces change from week to week. */
  function faces(kind, n, week) {
    if (n <= 0) return '<span class="none">–</span>';
    const set = FACES[kind]; let h = '';
    for (let i = 0; i < Math.min(n, 3); i++) h += set[(week + i) % set.length];
    return h + TIMES + n + '</b>';
  }
  function sumTo(w, f) { let s = 0; for (let i = 0; i < w && i < G.log.length; i++) s += f(G.log[i]); return s; }

  /* ---------- the chain picture ---------- */
  const ICON = ['\u{1F3EA}', '\u{1F69B}', '\u{1F3E2}', '\u{1F3ED}'];
  const NAME = ['Retailer', 'Wholesaler', 'Distributor', 'Factory'];
  /* f = { reveal, week, pos:[{stock,owed,order,way:[one week away, two weeks away]}],
           cust:{coming, glad, red}, say, wom }. cust.red: still waiting (plain) or turned away (wom) */
  function badge(html, label) { return '<span class="badge"' + (label ? ' aria-label="' + label + '"' : '') + '>' + html + '</span>'; }
  /* Three rows on one grid. Top: cases on their way, one step to the right each week.
     Middle: the four positions. Bottom: orders, which travel left and arrive at once.
     A shipment two weeks from its customer sits above the supplier; one week away,
     above the gap between the two; then it drops into the customer's stock. */
  function chainHTML(f) {
    let top = '', mid = '', bot = '';
    for (let i = 3; i >= 0; i--) {
      const p = f.pos[i], hide = !f.reveal && i > 0;
      const c = i - 1, open = i > 0 && (f.reveal || c === 0);   // is the road to customer c shown?
      const cust = open ? f.pos[c] : null;
      // top lane, above position i
      if (i === 0) top += '<div class="lane k on" data-k="arr"><span class="tip" aria-hidden="true">↓</span></div>';
      else top += '<div class="lane k' + (open ? ' on' : '') + '" data-k="r2_' + c + '">' +
        (open && cust.way[1] > 0 ? badge(cases(cust.way[1]), cust.way[1] + ' cases, two weeks away') : '') + '</div>';
      // the position itself
      const warn = hide && i === 1 && f.short && f.short.owed > 0;
      mid += '<div class="node' + (hide ? ' hid' : '') + (i === 0 ? ' me' : '') + (warn ? ' warn' : '') + '" data-k="n' + i + '">' +
        (warn ? '<span class="flag" aria-hidden="true">\u26A0\uFE0F</span>' : '') +
        '<div class="node-ico" aria-hidden="true">' + ICON[i] + '</div><div class="node-name">' + NAME[i] + (i === 0 ? ' (you)' : '') + '</div>';
      if (warn) mid += '<div class="owes-you">On back order: <b>' + f.short.owed + '</b></div>' +
        '<div class="node-note">You ordered ' + f.short.asked + '. It sent <b>' + f.short.sent + '</b>.</div>';
      else if (hide) mid += '<div class="node-note">' + (i === 1 && f.say ? f.say : 'Hidden while you play') + '</div>';
      else mid += '<div class="count" data-k="st' + i + '" aria-label="' + p.stock + ' cases in stock">' + cases(p.stock) + '</div>' +
        (i === 0 && f.wom ? '<div class="cap' + (p.stock >= CAP ? ' full' : '') + '">inventory holds ' + CAP + '</div>' + (p.back > 0 ? '<div class="owes">' + p.back + ' sent back</div>' : '') : '') +
        (p.owed > 0 && i > 0 ? '<div class="owes">backlog ' + p.owed + '</div>' : '') +
        (i === 3 ? '<div class="node-note">Producing ' + p.way[1] + ', then ' + p.way[0] + '</div>' : '');
      mid += '</div>';
      // bottom lane, under position i: the order it has received from its customer
      bot += '<div class="lane o' + (open || i === 0 ? ' on' : '') + '" data-k="un' + i + '">' +
        (open && cust.order != null ? badge(orderFor(cust.order), 'order for ' + cust.order + ' cases') : '') + '</div>';
      if (i > 0) {   // the gap between position i and its customer
        top += '<div class="lane k' + (open ? ' on' : '') + '" data-k="r1_' + c + '">' +
          (open && cust.way[0] > 0 ? badge(cases(cust.way[0]), cust.way[0] + ' cases, one week away') : '') + '</div>';
        mid += '<div class="gap" aria-hidden="true">→</div>';
        bot += '<div class="lane o' + (open ? ' on' : '') + '"><span class="tip" aria-hidden="true">←</span></div>';
      }
    }
    const q = f.cust;
    // three boxes beside the store: customers' orders come in at the top, then are filled, or wait on the backlog (turned away in wom)
    const cb = function (cls, k, title, html) { return '<div class="cbox' + cls + '" data-k="' + k + '"><h4>' + title + '</h4><div class="faces">' + html + '</div></div>'; };
    const cu = '<div class="custs">' + cb('', 'cin', 'Coming in', faces('ask', q.coming, f.week)) +
      cb(' glad', 'cserved', 'Orders filled', faces('glad', q.glad, q.gw || f.week)) +
      cb(' late', 'cout', f.wom ? 'Turned away' : 'On backlog', faces('late', q.red, f.wom ? q.gw || f.week : f.week)) + '</div>';
    return '<div class="chainwrap"><div class="chain3">' + cu + top + mid + bot + '</div></div>' +
      '<p class="note">Above the chain: cases on their way, moving one step towards the customer each week. Below it: orders, which arrive at once.</p>';
  }
  /* The picture for a finished week, with every position shown. */
  function frameAt(w) {
    const r = G.log[w - 1];
    return { reveal: true, week: w, wom: wom(),
      pos: r.pos.map(function (p) { return { stock: p.stock, owed: p.owed, order: p.order, way: p.way, back: p.back }; }),
      cust: { coming: 0, glad: r.pos[0].sent, red: wom() ? r.pos[0].turned : r.pos[0].owed } };
  }
  /* The picture during play: only what the retailer can see, following the animation step by step. */
  function drawChainPlay() {
    const rec = G.log[G.log.length - 1], last = G.log.length > 1 ? G.log[G.log.length - 2].pos[0].order : null;
    const pos = G.pos.map(function (p) { return { stock: p.stock, owed: p.owed, order: null, way: p.inbound }; });
    pos[0] = { stock: V.inventory, owed: 0, order: last, way: [V.s1, V.s2], back: V.back };
    const cust = { coming: V.coming, glad: V.glad, red: V.red, gw: V.gladWeek };
    // On a narrow screen the chain scrolls sideways: start at the retailer's end, and keep the player's place between redraws.
    const old = $('chainPlay').querySelector('.chainwrap'), keep = old && old.scrollWidth > old.clientWidth ? old.scrollLeft : null;
    $('chainPlay').innerHTML = chainHTML({ reveal: false, wom: wom(), week: rec.week, pos: pos, cust: cust, say: $('whoSay').innerHTML, short: ANS });
    const wrap = $('chainPlay').querySelector('.chainwrap');
    wrap.scrollLeft = keep == null ? wrap.scrollWidth : keep;
  }
  /* Where a flying token starts or ends. */
  function at(key) {
    return $('chainPlay').querySelector('[data-k="' + { who: 'n1', s2: 'r2_0', s1: 'r1_0', cel: 'st0', cus: 'cserved', cin: 'cin', cserved: 'cserved', cout: 'cout', ofrom: 'un0', oto: 'un1' }[key] + '"]');
  }

  /* ---------- speech bubbles ----------
     A tour of the screen, shown the first time someone plays and on request, and
     single bubbles the first time something important happens in a game. */
  const B = { steps: null, i: 0, target: null, hintQueue: [], seen: {} };
  const inChain = function (sel) { return function () { return $('chainPlay').querySelector(sel); }; };
  const byId = function (id) { return function () { return $(id); }; };
  function tourSteps() {
    const w = wom();
    return [
      { t: [byId('topStats')], h: 'Your goal',
        b: w ? 'Serve as many customers as you can. A customer you cannot serve is turned away and tells others, so fewer come next time. Your inventory holds ' + CAP + ' cases: cases that do not fit are sent back and lost. These counts blink red when they go up.'
             : 'Keep your total cost as low as you can. Only two things add to it, every week: each case in your inventory costs ' + money(CFG.holdCost) + ', and each case on your backlog, ordered by a customer and not yet shipped, costs ' + money(CFG.backlogCost) + '. Ordering is free, and so are the cases. So fill your customers\' orders on time, without keeping more beer than you need. The cost blinks red each time it goes up.' },
      { t: [inChain('[data-k="n0"]')], h: 'Your store',
        b: 'This is you. The number is how many cases are in your inventory right now.' + (w ? ' Your inventory holds ' + CAP + ' cases at most.' : '') },
      { t: [inChain('[data-k="cin"]')], h: 'Customers coming in',
        b: 'This week\'s customers. Each one orders one case. You do not know in advance how many will come.' },
      { t: [inChain('[data-k="cserved"]')], h: 'Orders filled',
        b: 'Customers whose orders you filled. When you send your order, cases are shipped from your inventory to them.' },
      { t: [inChain('[data-k="cout"]')], h: w ? 'Turned away' : 'On backlog',
        b: w ? 'Customers you could not serve. They leave without a case and tell others, so fewer come next time.'
             : 'Customers whose orders you could not fill. Their orders go on your backlog. They never cancel: they wait, and the backlog is filled first when cases arrive. Each case on backlog costs £1 a week.' },
      { t: [inChain('[data-k="n1"]')], h: 'Your wholesaler',
        b: 'Your supplier. You cannot see its stock. It tells you here what it will send. If it runs short, this box turns red and the rest of your order goes on back order.' },
      { t: [inChain('[data-k="r2_0"]'), inChain('[data-k="r1_0"]'), inChain('[data-k="arr"]')], h: 'Cases on the road',
        b: 'Cases the wholesaler has already sent you. Each week they move one step to the right. The batch nearest your store arrives next week, the other the week after.' },
      { t: [inChain('[data-k="un0"]'), inChain('[data-k="un1"]')], h: 'Orders',
        b: 'Your orders go along this row. An order reaches the wholesaler at once, but the cases take three weeks to reach you.' },
      { t: [inChain('[data-k="n2"]'), inChain('[data-k="n3"]')], h: 'Further up the chain',
        b: 'The wholesaler orders from a distributor, who orders from a factory. The computer plays both. You cannot see them while you play, but you will see the whole chain at the end.' },
      { t: [byId('panelWeek')], h: 'This week',
        b: 'The numbers for your decision: how many cases customers ordered, what is in your inventory, and what is already on its way to you.' },
      { t: [byId('panelOrder')], h: 'Your decision',
        b: 'Your only decision each week: how many cases to order. Type a number or use − and +, then press Send order.' },
      { t: [byId('panelLog')], h: 'Week by week',
        b: 'A record of every week so far. Numbers in red mark trouble: ' + (w ? 'customers turned away, cases sent back,' : 'orders left on backlog,') + ' or cases the wholesaler could not send.' },
      { t: [byId('tabModel')], h: 'Model your store',
        b: 'Draw your stock-and-flow diagram of the game here, and submit it for evaluation. The tab is open the whole time: draw while you play, after it, or both, and switch back and forth as you like.' },

    ];
  }
  function rectOf(fns) {
    let L = Infinity, T = Infinity, R = -Infinity, Bm = -Infinity;
    fns.forEach(function (f) {
      const e = f(); if (!e) return;
      const r = e.getBoundingClientRect(); if (!r.width && !r.height) return;
      L = Math.min(L, r.left); T = Math.min(T, r.top); R = Math.max(R, r.right); Bm = Math.max(Bm, r.bottom);
    });
    return L === Infinity ? null : { left: L, top: T, right: R, bottom: Bm, width: R - L, height: Bm - T };
  }
  function placeBubble() {
    if ($('bubble').hidden || !B.target) return;
    const r = rectOf(B.target), bu = $('bubble'), sp = $('spot');
    if (!r) { sp.hidden = true; return; }
    const pad = 6, gap = 14, m = 16;
    sp.hidden = false;
    sp.style.left = (r.left - pad) + 'px'; sp.style.top = (r.top - pad) + 'px';
    sp.style.width = (r.width + 2 * pad) + 'px'; sp.style.height = (r.height + 2 * pad) + 'px';
    const w = bu.offsetWidth, h = bu.offsetHeight, cx = r.left + r.width / 2;
    let top, side;
    if (r.bottom + pad + gap + h <= innerHeight - m) { top = r.bottom + pad + gap; side = 'below'; }
    else if (r.top - pad - gap - h >= m) { top = r.top - pad - gap - h; side = 'above'; }
    else { top = innerHeight - h - m; side = 'over'; }
    const left = Math.max(m, Math.min(innerWidth - m - w, cx - w / 2));
    bu.style.left = left + 'px'; bu.style.top = top + 'px';
    bu.className = 'bubble-' + side;
    bu.querySelector('.tail').style.left = Math.max(18, Math.min(w - 18, cx - left)) + 'px';
  }
  function openBubble(target, head, body, n, last) {
    B.target = target;
    $('bubbleHead').textContent = head; $('bubbleBody').textContent = body;
    $('bubbleN').textContent = n || '';
    $('bBack').hidden = !B.steps || B.i === 0;
    $('bNext').textContent = last ? (B.steps ? 'Start playing' : 'Got it') : 'Next';
    $('bubble').hidden = false;
    const first = rectOf(target) && target.map(function (f) { return f(); }).filter(Boolean)[0];
    if (first) first.scrollIntoView({ block: 'center', inline: 'nearest' });
    placeBubble();
    requestAnimationFrame(placeBubble);
    $('bNext').focus({ preventScroll: true });
  }
  function closeBubble() {
    $('bubble').hidden = true; $('spot').hidden = true; B.target = null;
    if (B.steps) { B.steps = null; try { localStorage.setItem('pubgame.toured', '1'); } catch (e) {} }
  }
  function tourAt(i) {
    B.i = i; const st = B.steps[i];
    openBubble(st.t, st.h, st.b, (i + 1) + ' of ' + B.steps.length, i === B.steps.length - 1);
  }
  function tour() { B.hintQueue = []; B.steps = tourSteps(); tourAt(0); }
  function next() {
    if (B.steps) { if (B.i < B.steps.length - 1) tourAt(B.i + 1); else { closeBubble(); $('order').focus(); } return; }
    closeBubble(); nextHint();
  }
  /* A bubble the first time something happens in a game. */
  function hint(key, target, head, body) {
    if (B.seen[key]) return; B.seen[key] = true;
    B.hintQueue.push([target, head, body]);
  }
  function nextHint() {
    if (B.steps || !$('bubble').hidden || !B.hintQueue.length || $('play').hidden) return;
    const h = B.hintQueue.shift(); openBubble(h[0], h[1], h[2], '', true);
  }
  /* At each pause: anything new worth a word? */
  function checkHints(rec) {
    const me = rec.pos[G.seat], prev = G.log.length > 1 ? G.log[G.log.length - 2].pos[G.seat] : null;
    if (ANS && ANS.owed > 0)
      hint('short', [inChain('[data-k="n1"]')], 'The wholesaler has run short',
        'It sent ' + ANS.sent + ' cases this week. The rest of what you ordered is on back order: it will be sent when the wholesaler has cases again, on top of anything you order from now on.');
    if (!wom() && V.red > 0)
      hint('waiting', [inChain('[data-k="cout"]')], 'Orders on backlog',
        'You could not fill every order. These customers wait for their cases, and each case on backlog costs £1 a week until you ship it.');
    if (wom() && prev && prev.turned > 0)
      hint('turned', [byId('topStats')], 'Customers were turned away',
        'Last week ' + prev.turned + (prev.turned === 1 ? ' customer' : ' customers') + ' left without a case. They tell others, so fewer customers come in for a while.');
    if (wom() && me.back > 0)
      hint('back', [inChain('[data-k="n0"]')], 'Your inventory was full',
        me.back + (me.back === 1 ? ' case' : ' cases') + ' of this week\'s delivery did not fit, and went back to the wholesaler. They are lost.');
    nextHint();
  }

  /* ---------- the lane ---------- */
  function tokens(el, sym, n, cls) {
    el.textContent = '';
    const k = Math.min(n, MAXTOK);
    for (let i = 0; i < k; i++) {
      const s = document.createElement('span');
      s.textContent = sym; if (cls) s.className = cls;
      el.appendChild(s);
    }
    if (n > k) { const m = document.createElement('span'); m.className = 'more'; m.textContent = '+' + (n - k); el.appendChild(m); }
  }
  /* Words and columns that differ between the two scenarios. */
  function setMode() {
    const w = wom();
    document.querySelectorAll('.st-plain').forEach(function (e) { e.hidden = w; });
    document.querySelectorAll('.st-wom').forEach(function (e) { e.hidden = !w; });
    $('topStats').classList.toggle('is-wom', w);
    $('tag').textContent = (w ? 'Word of mouth.' : 'The Beer Game.') + ' One player, running the retailer.';
    $('whyLabel').textContent = w ? 'What made it hard to serve every customer?' : 'What made it hard to keep your costs down?';
    $('logHead').innerHTML = w
      ? '<tr><th rowspan="2">Week</th><th colspan="6" class="grp">Your store</th><th colspan="3" class="grp">Your order and the wholesaler\'s answer</th><th class="grp">Score</th></tr>' +
        '<tr><th>Customers came</th><th>Delivered to you</th><th>Sent back</th><th>Served</th><th>Turned away</th><th>Inventory at end</th><th>You ordered</th><th>Wholesaler sent</th><th>On back order with the wholesaler</th><th>Served so far</th></tr>'
      : '<tr><th rowspan="2">Week</th><th colspan="5" class="grp">Your store</th><th colspan="3" class="grp">Your order and the wholesaler\'s answer</th><th colspan="2" class="grp">Cost</th></tr>' +
        '<tr><th>Customers ordered</th><th>Delivered to you</th><th>Shipped</th><th>Backlog at end</th><th>Inventory at end</th><th>You ordered</th><th>Wholesaler sent</th><th>On back order with the wholesaler</th><th>Week\'s cost</th><th>Cost so far</th></tr>';
    $('logBody').parentNode.className = 'log ' + (w ? 'log-wom' : 'log-plain');
    $('logNote').textContent = 'Newest week first. What the wholesaler sends in answer to an order reaches you three weeks after you placed it. It sends less than you ordered when its own stock runs out, and puts the rest on back order.' +
      (w ? ' "Sent back" counts cases that did not fit in your inventory.' : '');
    $('hStock').textContent = $('hRefStock').textContent = w ? 'Inventory' : 'Net inventory';
    $('lStock').textContent = $('lRefStock').textContent = w ? 'Cases in your inventory at the end of each week. It holds ' + CAP + '.' : 'Cases in your inventory, minus cases on backlog';
    $('barsNote').textContent = w ? 'Right of the line is stock. Left of the line is cases on back order to the next position.' : 'Right of the line is inventory. Left of the line is backlog.';
  }
  /* One row a week, newest first. A row fills in as the week goes on: customers and the
     delivery when it opens, the serving once the player has ordered, and the wholesaler's
     answer to that order straight after. */
  function drawTable() {
    const cell = function (v, cls) { return '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + (v == null ? '–' : v) + '</td>'; };
    const w = wom(); let h = '';
    for (let k = G.log.length - 1; k >= 0; k--) {
      const r = G.log[k], me = r.pos[G.seat], nxt = G.log[k + 1], sup = nxt ? nxt.pos[G.seat + 1] : null;
      const served = k < G.log.length - 1 || (V && V.stage === 'done' && V.gladWeek === r.week);
      const answer = cell(me.order) + cell(sup ? sup.sent : null, sup && sup.sent < me.order ? 'bad' : '') + cell(sup ? sup.owed : null, sup && sup.owed > 0 ? 'bad' : '');
      h += '<tr><th scope="row">' + r.week + '</th>' + cell(me.asked) + cell(me.arrived);
      if (w) h += cell(me.back, me.back > 0 ? 'bad' : '') + cell(served ? me.sent : null) + cell(served ? me.turned : null, served && me.turned > 0 ? 'bad' : '') +
        cell(served ? me.stock : null) + answer + cell(served ? me.served : null);
      else h += cell(served ? me.sent : null) + cell(served ? me.owed : null, served && me.owed > 0 ? 'bad' : '') + cell(served ? me.stock : null) +
        answer + cell(served ? money(me.weekCost) : null) + cell(served ? money(me.cost) : null);
      h += '</tr>';
    }
    $('logBody').innerHTML = h;
  }
  function drawLane() {
    const w = wom(), there = V.coming + (w ? 0 : V.red);
    tokens($('tS2'), CASE, V.s2); $('nS2').textContent = V.s2;
    tokens($('tS1'), CASE, V.s1); $('nS1').textContent = V.s1;
    tokens($('tCel'), CASE, V.inventory); $('nCel').textContent = w ? V.inventory + ' / ' + CAP : V.inventory;
    tokens($('tCus'), PERSON, there, 'waiting'); $('nCus').textContent = there;
    if (w) $('hCus').textContent = V.coming > 0 ? 'Asking for cases'
      : V.red > 0 ? V.red + ' turned away, ' + V.glad + ' served' : V.glad > 0 ? 'All ' + V.glad + ' served' : 'Nobody here yet';
    else $('hCus').textContent = there === 0 ? 'No orders waiting' : V.stage === 'done' ? 'Waiting on your backlog' : 'Ordering cases';
    drawChainPlay(); drawTable();
  }
  function fly(sym, from, to, n, ms, label) {
    if (!ms || n <= 0 || $('play').hidden) return Promise.resolve();   // nothing to watch while the model tab is open
    if (!$('chainPlay').hidden) {
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), s = document.createElement('span');
      s.className = 'flyer badge'; s.innerHTML = label || cases(n);
      s.style.left = (a.left + a.width / 2) + 'px'; s.style.top = (a.top + a.height / 2) + 'px';
      $('fx').appendChild(s);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      return s.animate([{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))' }],
        { duration: ms, easing: 'ease-in-out', fill: 'forwards' }).finished.then(function () { s.remove(); }, function () { s.remove(); });
    }
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), k = Math.min(n, 6), jobs = [];
    for (let i = 0; i < k; i++) {
      const s = document.createElement('span');
      s.className = 'flyer'; s.textContent = sym;
      const jx = (i % 3 - 1) * 16, jy = (Math.floor(i / 3) - 0.5) * 18;
      const x0 = a.left + a.width / 2 + jx, y0 = a.top + a.height / 2 + jy;
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      s.style.left = x0 + 'px'; s.style.top = y0 + 'px';
      $('fx').appendChild(s);
      const anim = s.animate(
        [{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))' }],
        { duration: ms, delay: i * 45, easing: 'ease-in-out', fill: 'forwards' });
      jobs.push(anim.finished.then(function () { s.remove(); }, function () { s.remove(); }));
    }
    return Promise.all(jobs);
  }

  /* ---------- the week ---------- */
  /* What the wholesaler tells the retailer about the order it has just received. */
  function reply(rec) {
    const s = rec.pos[G.seat + 1], cases = function (n) { return n + (n === 1 ? ' case' : ' cases'); };
    let t = s.asked === 0 ? 'No new order from you. ' : 'Order received: <b>' + cases(s.asked) + '</b>. ';
    if (s.owed > 0) t += 'Sending <b>' + s.sent + '</b> this week. <span class="short">On back order for you: <b>' + s.owed + '</b>.</span>';
    else if (s.sent > s.asked) t += 'Sending <b>' + s.sent + '</b> this week, which clears your back order.';
    else if (s.sent > 0) t += 'Sending all of them this week.';
    else t += 'Nothing to send.';
    $('whoSay').innerHTML = t;
    ANS = { asked: s.asked, sent: s.sent, owed: s.owed };
    const al = $('alert');
    al.hidden = s.owed <= 0;
    if (s.owed > 0) al.innerHTML = '<span class="alert-ico" aria-hidden="true">\u26A0\uFE0F</span><div><b>The wholesaler has run short.</b> ' +
      (s.asked > 0 ? 'You ordered ' + cases(s.asked) + '. It sent ' + s.sent + ' and put the rest on back order. ' : 'It could send only ' + s.sent + ' this week. ') +
      '<b>' + cases(s.owed) + '</b> ' + (s.owed === 1 ? 'is' : 'are') + ' now on back order for you. They are not lost: they will be sent as soon as the wholesaler has them, on top of anything you order from now on.</div>';
  }
  /* Cases that did not fit in the inventory. */
  function wasteAlert(n) {
    const al = $('alert2');
    al.hidden = n <= 0;
    if (n > 0) al.innerHTML = '<span class="alert-ico" aria-hidden="true">⚠️</span><div><b>Your inventory is full.</b> It holds ' + CAP + ' cases. ' +
      (n === 1 ? '<b>1 case</b> of this week\'s delivery did not fit and was' : '<b>' + n + ' cases</b> of this week\'s delivery did not fit and were') + ' sent back.</div>';
  }
  /* The reminder: the score blinks from white to red when it gets worse, redder for a
     worse week, and the line beside it says what made it go up. */
  function blink(el, heat) {
    heat = Math.max(0.2, Math.min(1, heat));
    const mix = function (a, b) { return Math.round(a + (b - a) * heat); };
    el.style.setProperty('--hot', 'rgb(' + mix(255, 200) + ',' + mix(214, 20) + ',' + mix(205, 12) + ')');
    el.style.setProperty('--hotInk', heat > 0.45 ? '#fff' : '#3a0a06');
    el.style.setProperty('--warm', 'color-mix(in srgb, var(--owed) ' + Math.round(40 + 60 * heat) + '%, var(--fg))');
    el.classList.remove('heat', 'warm'); void el.offsetWidth; el.classList.add('heat', 'warm');
  }
  function cool() { ['totC', 'totT', 'totW'].forEach(function (id) { $(id).classList.remove('heat', 'warm'); }); }
  function costLine(me, week) {
    if (wom()) {
      const bits = [];
      if (me && me.turned > 0) bits.push('<b>' + me.turned + ' turned away</b> in week ' + week + ': they tell others, so fewer will come');
      if (me && me.back > 0) bits.push('<b>' + me.back + ' cases sent back</b> in week ' + week + ': your inventory holds ' + CAP);
      $('whyCost').innerHTML = bits.length ? bits.join(' · ') : 'Turned away: customers you cannot serve · Sent back: cases that do not fit your inventory of ' + CAP;
      $('whyCost').classList.toggle('bad', bits.length > 0);
      return;
    }
    if (me && me.weekCost > 0)
      $('whyCost').innerHTML = '<b>+' + money(me.weekCost) + '</b> in week ' + week + ': ' +
        [me.stock > 0 ? 'inventory ' + me.stock + ' × ' + money(CFG.holdCost) : '', me.owed > 0 ? 'backlog ' + me.owed + ' × ' + money(CFG.backlogCost) : ''].filter(Boolean).join(' + ');
    else $('whyCost').innerHTML = 'Adds to your cost each week: ' + money(CFG.holdCost) + ' per case in the inventory · ' + money(CFG.backlogCost) + ' per case on backlog';
    $('whyCost').classList.toggle('bad', !!(me && me.weekCost > 0));
  }
  function totals(served, turned, wasted) {
    $('tot').textContent = served; $('totT').textContent = turned; $('totW').textContent = wasted;
  }
  function facts(list) {
    $('facts').innerHTML = list.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('');
  }
  /* The panel at the moment the player orders: this week's delivery is in, this week's
     customers are waiting, nobody has been served yet. */
  function drawFacts(rec) {
    const me = rec.pos[G.seat], p = G.pos[G.seat], inInventory = p.stock + me.sent;
    const prev = G.log.length > 1 ? G.log[G.log.length - 2] : null;
    $('wk').textContent = rec.week;
    if (wom()) {
      facts([['Customers want', me.asked], ['In your inventory', inInventory + ' of ' + CAP], ['Room left in the inventory', CAP - inInventory],
        ['Delivered this week', me.arrived + (me.back > 0 ? ' (' + me.back + ' sent back)' : '')],
        ['On its way to you', p.inbound[0] + p.inbound[1]], ['On back order for you', ANS ? ANS.owed : 0]]);
      totals(me.served - me.sent, me.turnedAll - me.turned, me.wasted);
      $('rates').innerHTML = 'Your inventory holds <b>' + CAP + '</b> cases. A delivery that does not fit is sent back. A customer you cannot serve leaves.';
    } else {
      facts([['Cases customers ordered', me.asked], ['In your inventory', inInventory], ['Backlog from before', p.owed + me.sent - me.asked],
        ['Delivered this week', me.arrived], ['Cost last week', prev ? money(prev.pos[G.seat].weekCost) : '–'],
        ['On its way to you', p.inbound[0] + p.inbound[1]]]);
      $('totC').textContent = money(p.cost - me.weekCost);
      $('rates').innerHTML = 'Rates: <b>' + money(CFG.holdCost) + '</b> a week for each case in the inventory · <b>' + money(CFG.backlogCost) + '</b> a week for each case on backlog · ordering and the cases themselves are free.';
    }
    if (prev) drawLast(prev, true);
    else { $('lastWk').textContent = ''; $('sumWk').textContent = ''; }
    const past = G.log.filter(function (r) { return r.pos[G.seat].order != null; }).slice(-4)
      .map(function (r) { return 'week ' + r.week + ': ' + r.pos[G.seat].order; });
    $('past').textContent = 'Your recent orders: ' + (past.length ? past.join(', ') : 'none yet');
  }
  /* What came of a week once its customers were served. */
  function drawLast(rec, keepTotals) {
    const me = rec.pos[G.seat];
    if (wom()) {
      $('lastWk').textContent = 'Week ' + rec.week + ': ' + me.asked + (me.asked === 1 ? ' customer came' : ' customers came') + '. You served ' + me.sent +
        (me.turned > 0 ? ' and turned ' + me.turned + ' away.' : me.asked > 0 ? ', all of them.' : '.');
      $('sumWk').innerHTML = '<b>Customers served so far</b> <span>' + (me.served - me.sent) + ' + ' + me.sent + ' = <b>' + me.served + '</b></span>' +
        '<span class="sofar">' + (me.turned > 0 ? 'People who left without a case tell others. Expect a smaller crowd.' : 'Everyone was served. Word gets around, and the crowd grows.') + '</span>';
      if (!keepTotals) {
        totals(me.served, me.turnedAll, me.wasted);
        if (me.turned > 0) blink($('totT'), me.turned / 6);
        if (me.back > 0) blink($('totW'), me.back / 8);
        costLine(me, rec.week);
      }
    } else {
      $('lastWk').textContent = 'Week ' + rec.week + ': you shipped ' + me.sent + (me.owed > 0 ? ', and ' + me.owed + (me.owed === 1 ? ' case is' : ' cases are') + ' on backlog' : ', and your backlog is empty') + '.';
      // the week's cost written out from its two parts
      $('sumWk').innerHTML = '<b>Week ' + rec.week + ' cost</b> <span>inventory ' + me.stock + ' × ' + money(CFG.holdCost) + ' = ' + money(me.stock * CFG.holdCost) + '</span> <span>+ backlog ' + me.owed + ' × ' + money(CFG.backlogCost) + ' = ' + money(me.owed * CFG.backlogCost) + '</span> <span>= <b>' + money(me.weekCost) + '</b></span> <span class="sofar">Cost so far ' + money(me.cost - me.weekCost) + ' + ' + money(me.weekCost) + ' = <b>' + money(me.cost) + '</b></span>';
      if (!keepTotals) {
        $('totC').textContent = money(me.cost);
        if (me.weekCost > 0) blink($('totC'), me.weekCost / 24);   // an ordinary week (about £6) pale, £24 or more the hottest red
        costLine(me, rec.week);
      }
    }
  }
  /* served = false: the view before this week's customers get their cases.
     V.red is the red box: customers still waiting (plain) or turned away this week (wom). */
  function syncView(rec, served) {
    const p = G.pos[G.seat], me = rec.pos[G.seat], hold = served ? 0 : me.sent;
    const red = wom() ? (served ? me.turned : 0) : (served ? p.owed : p.owed + me.sent - me.asked);
    V = { s2: p.inbound[1], s1: p.inbound[0], inventory: p.stock + hold,
      coming: served ? 0 : me.asked, glad: served ? me.sent : 0, red: red, back: me.back,
      gladWeek: rec.week, stage: served ? 'done' : 'asking' };
  }
  function lock(on) {
    busy = on;
    ['sendBtn', 'less', 'more', 'order', 'autoBtn'].forEach(function (id) { $(id).disabled = on; });
  }

  function start() {
    clearInterval(timer);
    G = Engine.newGame(0, MODE);
    $('refPanel').hidden = true;     // a new game: the reference mode returns when it ends
    setMode();
    const rec = Engine.beginWeek(G);
    Model.startGame(G); TAB = 'game';
    syncView(rec, false); reply(rec); wasteAlert(0); drawLane(); drawFacts(rec);
    $('order').value = CFG.startFlow; $('why').value = '';
    cool(); costLine(null);
    closeBubble(); B.seen = {}; B.hintQueue = [];
    show('play'); pubEnd(); lock(false);
    let toured = false; try { toured = localStorage.getItem('pubgame.toured') === '1'; } catch (e) {}
    if (!toured) requestAnimationFrame(tour);
  }
  function home() { clearInterval(timer); closeBubble(); G = null; TAB = 'game'; $('tag').textContent = 'One player, running the retailer.'; show('intro'); }
  /* This week's customers get their cases from the inventory. Where customers wait (plain), the
     longest wait comes first: cases go to those already waiting, then to this week's customers.
     Where they do not (wom), nobody is waiting, and those left without a case are turned away. */
  async function serve(rec, step) {
    const me = rec.pos[G.seat], p = G.pos[G.seat];
    const fromOld = Math.min(me.sent, V.red), fromNew = me.sent - fromOld, left = V.coming - fromNew;
    await fly(CASE, at('cel'), at('cus'), me.sent, step);
    V.inventory -= me.sent; V.coming = 0; V.red -= fromOld; V.gladWeek = rec.week;
    if (!$('chainPlay').hidden && step > 0) {
      drawChainPlay();
      await Promise.all([
        fly('', at('cout'), at('cserved'), fromOld, step, faces('glad', fromOld, rec.week)),
        fly('', at('cin'), at('cserved'), fromNew, step, faces('glad', fromNew, rec.week)),
        fly('', at('cin'), at('cout'), left, step, faces('late', left, rec.week))]);
    }
    V.red += left; V.glad = me.sent; V.stage = 'done'; drawLane();
    console.assert(V.inventory === p.stock && V.s1 === p.inbound[0] && V.s2 === p.inbound[1] && V.red === (wom() ? me.turned : p.owed), 'view out of step with engine');
    drawLast(rec);
  }

  /* The game waits with the week's customers waiting at the store. On the player's order:
     they are served (or not), the order goes out, the cases on the road move a step,
     and next week's customers come in. */
  async function send() {
    if (busy) return;
    let o = parseInt($('order').value, 10);
    if (isNaN(o) || o < 0) o = 0; if (o > 99) o = 99;
    $('order').value = o;
    closeBubble(); B.hintQueue = [];
    lock(true);
    const sp = speed(), step = 520 * sp;
    // 1. this week's customers are served
    await serve(G.log[G.log.length - 1], step);
    await wait(step * 0.7);
    // 2. the order goes to the wholesaler
    await fly(SLIP, at('ofrom'), at('oto'), 1, $('chainPlay').hidden ? step : step * 0.6, orderFor(o));
    const orders = {}; orders[G.seat] = o;
    Engine.endWeek(G, orders);
    const before = { s1: V.s1, s2: V.s2 };
    const rec = Engine.beginWeek(G), me = rec.pos[G.seat], p = G.pos[G.seat];
    Model.weeksUpTo(G, G.log.length - 2);   // last week is complete: served, ordered, answered
    $('wk').textContent = rec.week;
    reply(rec);
    V.back = 0; wasteAlert(0); drawLane();
    // 3. the nearest lot reaches the inventory, which takes only what fits
    await fly(CASE, at('s1'), at('cel'), before.s1, step);
    V.inventory += me.arrived; V.s1 = 0; V.back = me.back; drawLane();
    if (me.back > 0) {
      wasteAlert(me.back); $('totW').textContent = me.wasted;
      await fly(CASE, at('cel'), at('who'), me.back, step, '↩ ' + cases(me.back));
    }
    // 4. the next lot moves one slot closer
    await fly(CASE, at('s2'), at('s1'), before.s2, step);
    V.s1 = before.s2; V.s2 = 0; drawLane();
    // 5. the wholesaler sends what it can
    await fly(CASE, at('who'), at('s2'), p.inbound[1], step);
    V.s2 = p.inbound[1]; drawLane();
    // 6. last week's customers have gone; this week's come in, and the game waits for the order
    V.glad = 0; if (wom()) V.red = 0; drawLane(); await wait(step * 0.5);
    V.coming = me.asked; V.stage = 'asking'; drawLane();
    drawFacts(rec);
    if (Engine.finished(G)) {   // the last week: no order left to place
      await wait(step); await serve(rec, step); await wait(step);
      closeBubble(); show('commit'); $('why').focus(); return;
    }
    lock(false);
    $('order').focus(); $('order').select();
    checkHints(rec);
  }

  function autoplay() {
    if (busy) return;
    let rec = null;
    while (!Engine.finished(G)) { Engine.endWeek(G, {}); rec = Engine.beginWeek(G); }
    Model.weeksUpTo(G, G.log.length - 2);
    closeBubble();
    if (rec) { syncView(rec, true); reply(rec); wasteAlert(0); drawLane(); drawFacts(rec); drawLast(rec); }
    show('commit');
  }

  /* ---------- charts ---------- */
  function lineChart(el, series, upto, yMin, yMax, W, H) {
    W = W || 440; H = H || 240;
    const L = 34, R = 84, T = 10, B = 26, n = CFG.weeksPlayed;
    const x = function (w) { return L + (w - 1) / (n - 1) * (W - L - R); };
    const y = function (v) { return T + (yMax - v) / (yMax - yMin) * (H - T - B); };
    const span = yMax - yMin, stepY = span <= 20 ? 4 : span <= 50 ? 10 : span <= 120 ? 20 : 40;
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + el.getAttribute('data-label') + '">';
    for (let v = Math.ceil(yMin / stepY) * stepY; v <= yMax; v += stepY) {
      s += '<line class="' + (v === 0 ? 'axis' : 'grid') + '" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/>';
      s += '<text class="tick" x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
    }
    for (let w = 5; w <= n; w += 5) s += '<text class="tick" x="' + x(w) + '" y="' + (H - 8) + '" text-anchor="middle">' + w + '</text>';
    const ends = [];
    series.forEach(function (se) {
      const pts = [];
      for (let w = 1; w <= upto; w++) { const v = se.vals[w - 1]; if (v != null) pts.push(x(w) + ',' + y(v)); }
      if (!pts.length) return;
      s += '<polyline class="ser s-' + se.key + '" points="' + pts.join(' ') + '"/>';
      const last = pts[pts.length - 1].split(',');
      ends.push({ key: se.key, label: se.label, x: +last[0], y: +last[1] });
    });
    ends.sort(function (a, b) { return a.y - b.y; });
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;
    const floor = H - B - 2;
    if (ends.length && ends[ends.length - 1].y > floor) {
      ends[ends.length - 1].y = floor;
      for (let i = ends.length - 2; i >= 0; i--) if (ends[i + 1].y - ends[i].y < 14) ends[i].y = ends[i + 1].y - 14;
    }
    ends.forEach(function (e) { s += '<text class="end f-' + e.key + '" x="' + (e.x + 6) + '" y="' + (e.y + 4) + '">' + e.label + '</text>'; });
    el.innerHTML = s + '</svg>';
  }
  const col = function (i, f) { return G.log.map(function (r) { return r.pos[i][f]; }); };
  const nice = function (v, step) { return Math.ceil(v / step) * step; };

  function drawChain(w) {
    $('rWk').textContent = w; $('scrub').value = w;
    $('chainReplay').innerHTML = chainHTML(frameAt(w));
    const demand = G.log.map(function (r) { return r.demand; });
    const keys = ['pub', 'who', 'dis', 'bre'], labels = ['Retailer', 'Wholesaler', 'Distributor', 'Factory'];
    let top = 8; const ser = [{ key: 'dem', label: 'Customers', vals: demand }];
    for (let i = 0; i < 4; i++) { const v = col(i, 'order'); top = Math.max(top, Math.max.apply(null, v.filter(function (q) { return q != null; }))); ser.push({ key: keys[i], label: labels[i], vals: v }); }
    lineChart($('cChain'), ser, w, 0, nice(top, top > 50 ? 20 : 10), 900, 320);
    let big = 1; G.log.forEach(function (r) { r.pos.forEach(function (p) { big = Math.max(big, Math.abs(p.net)); }); });
    const rec = G.log[w - 1], order = [3, 2, 1, 0];
    $('bars').innerHTML = order.map(function (i) {
      const net = rec.pos[i].net, pct = Math.abs(net) / big * 50;
      return '<div class="bar-row"><span>' + labels[i] + (i === 0 ? ' (you)' : '') + '</span>' +
        '<div class="bar-track"><div class="bar-fill ' + (net >= 0 ? 'pos' : 'neg') + '" style="width:' + pct + '%"></div></div>' +
        '<span class="bar-val' + (net < 0 ? ' owed-n' : '') + '">' + (net < 0 ? 'backlog ' + (-net) : net) + '</span></div>';
    }).join('');
  }


  /* ---------- the personal message after the game ----------
     Built from the player's own record: what cost them money (against the lowest cost the
     game allows, CFG.best), customers kept waiting, cases piled up, orders far above demand,
     and weeks the wholesaler ran short. */
  function story() {
    const L = G.log, P = [];
    const span = function (ws) { return ws.length === 1 ? 'in week ' + ws[0] : 'in ' + ws.length + ' weeks, between week ' + ws[0] + ' and week ' + ws[ws.length - 1]; };
    const top = function (rows, f) { return rows.reduce(function (b, r) { return f(r) > f(b) ? r : b; }); };
    const weeks = function (f) { return L.filter(f).map(function (r) { return r.week; }); };
    let head;
    if (wom()) {
      const T = G.turned, W = G.wasted, tw = weeks(function (r) { return r.pos[0].turned > 0; });
      head = 'You served <b>' + G.served + '</b> customers.';
      if (T) {
        const low = Math.min.apply(null, L.filter(function (r) { return r.week > tw[0]; }).map(function (r) { return r.demand; }).concat([L[L.length - 1].demand]));
        P.push(T + (T === 1 ? ' customer was' : ' customers were') + ' turned away, the first in week ' + tw[0] + '. Each one put others off, so your crowd fell to ' + low + ' a week at its lowest. ' +
          'In this game, as in a real store, a customer you cannot serve is gone.');
      } else P.push('You never turned anyone away, so word of mouth worked for you: your crowd grew from ' + CFG.crowdStart + ' to ' + Math.max.apply(null, L.map(function (r) { return r.demand; })) + ' a week.');
      if (W) P.push(W + (W === 1 ? ' case was' : ' cases were') + ' sent back because your inventory holds only ' + CAP + '.');
    } else {
      const C = G.pos[0].cost, B = CFG.best.cost;
      const hold = L.reduce(function (t, r) { return t + CFG.holdCost * r.pos[0].stock; }, 0), owe = L.reduce(function (t, r) { return t + CFG.backlogCost * r.pos[0].owed; }, 0);
      head = 'Your total cost was <b>' + money(C) + '</b>. ' +
        (C <= B + 0.01 ? 'That is as low as this game goes, even with hindsight. Well played.'
          : C <= B * 1.15 ? 'That is close to the lowest this game allows, about ' + money(B) + ' even with hindsight. Well played.'
            : 'With hindsight, knowing every week\'s customers in advance, this game can be played for about ' + money(B) + ', so about ' + money(C - B) + ' of yours could have been avoided.') +
        (owe === 0 ? ' All of your cost came from cases sitting in your inventory.' : hold === 0 ? ' All of your cost came from cases on backlog.'
          : ' Of your cost, ' + money(owe) + ' came from cases on backlog and ' + money(hold) + ' from cases sitting in your inventory.');
      P.push('In week 5 customer orders doubled, from 4 to 8 cases a week, and stayed there.');
      const ws = weeks(function (r) { return r.pos[0].owed > 0; });
      if (ws.length) {
        const pk = top(L, function (r) { return r.pos[0].owed; });
        P.push('Customer orders waited on your backlog ' + span(ws) + '. At the worst, in week ' + pk.week + ', ' + pk.pos[0].owed + (pk.pos[0].owed === 1 ? ' case was' : ' cases were') + ' on backlog. ' +
          'Here customers wait patiently and never cancel. Real customers might cancel and buy elsewhere, and some would not come back.');
      }
      const late = L.filter(function (r) { return r.week >= 5; }), pile = top(late, function (r) { return r.pos[0].stock; });
      const mean = late.reduce(function (t, r) { return t + r.pos[0].stock; }, 0) / late.length;
      const piled = pile.pos[0].stock > 16, idle = !piled && mean > 8;     // a peak of over two weeks of customers, or over a week on average
      if (piled) P.push('Cases piled up: in week ' + pile.week + ' your inventory held ' + pile.pos[0].stock + ' cases, more than two weeks of customer orders.' +
        (ws.length ? ' So your inventory swung between too few cases and too many. That swing is what this game is known for.' : ''));
      if (idle) P.push('Cases sat in your inventory week after week: from week 5 on it held ' + Math.round(mean) + ' on average, more than a week of customer orders. Each one cost ' + money(CFG.holdCost) + ' a week.');
      const po = top(L, function (r) { return r.pos[0].order || 0; });
      if (po.pos[0].order > 12) P.push('You ordered up to ' + po.pos[0].order + ' cases in a week (week ' + po.week + '), though customers never ordered more than 8.');
      const ss = weeks(function (r) { return r.pos[1].owed > 0; });
      if (ss.length) P.push('Your wholesaler ran short ' + span(ss) + ', so part of what you ordered came late. A sudden jump in orders can do that, all the way up the chain.');
      if (!ws.length && !piled && !idle) P.push('No customer order ever waited on your backlog, and your inventory never held much more than you needed.');
    }
    $('story').innerHTML = '<p>' + head + '</p><ul class="story-list">' + P.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ul>';
  }
  /* the retailer's two charts, the reference mode: on the results screen and in the modelling tab */
  function drawPub(idOrders, idStock) {
    const n = CFG.weeksPlayed, demand = G.log.map(function (r) { return r.demand; });
    const myOrders = col(0, 'order');
    const peak = function (a) { return Math.max.apply(null, a.filter(function (q) { return q != null; })); };
    const top = Math.max(8, peak(myOrders), peak(demand));
    lineChart($(idOrders), [{ key: 'dem', label: 'Customers', vals: demand }, { key: 'pub', label: 'You', vals: myOrders }], n, 0, nice(top, top > 40 ? 20 : top > 20 ? 10 : 4));
    if (wom()) {
      const myStock = col(0, 'stock');
      lineChart($(idStock), [{ key: 'pub', label: 'Inventory', vals: myStock }], n, 0, nice(Math.max(CAP, peak(myStock)), 4));
    } else {
      const myNet = col(0, 'net');
      const lo = Math.min(0, Math.min.apply(null, myNet)), hi = Math.max(12, Math.max.apply(null, myNet)), st = hi - lo > 50 ? 20 : 10;
      lineChart($(idStock), [{ key: 'pub', label: 'Net', vals: myNet }], n, Math.floor(lo / st) * st, nice(hi, st));
    }
  }
  let refOpened = false;   // the reference-mode panel opens by itself once; after that it stays as the player leaves it
  function results() {
    show('results');
    drawPub('cMineOrders', 'cMineStock'); drawPub('cRefOrders', 'cRefStock');
    const said = $('why').value.trim();
    $('said').textContent = $('refSaid').textContent = said || 'You left this blank.';
    $('refPanel').hidden = false;
    if (!refOpened) { $('refPanel').open = true; refOpened = true; }
    drawChain(CFG.weeksPlayed);
    story();
    Model.gameComment($('story').innerText);     // the AI's comment on what they wrote, set against the summary
  }
  function replay() {
    clearInterval(timer);
    let w = 1; drawChain(w); $('playBtn').textContent = 'Playing';
    timer = setInterval(function () {
      w += 1; drawChain(w);
      if (w >= CFG.weeksPlayed) { clearInterval(timer); $('playBtn').textContent = 'Play again'; }
    }, 520);
  }

  /* ---------- wiring ---------- */
  $('cMineOrders').setAttribute('data-label', 'Customer demand and your orders by week');
  $('cMineStock').setAttribute('data-label', 'Your stock by week');
  $('cRefOrders').setAttribute('data-label', 'Customer demand and your orders by week');
  $('cRefStock').setAttribute('data-label', 'Your stock by week');
  $('cChain').setAttribute('data-label', 'Orders placed each week by all four positions');
  $('startBtn').addEventListener('click', start);
  $('sendBtn').addEventListener('click', send);
  $('order').addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); });
  $('less').addEventListener('click', function () { $('order').value = Math.max(0, (parseInt($('order').value, 10) || 0) - 1); });
  $('more').addEventListener('click', function () { $('order').value = Math.min(99, (parseInt($('order').value, 10) || 0) + 1); });
  $('autoBtn').addEventListener('click', autoplay);
  $('seeBtn').addEventListener('click', function () { Model.gameEnd(G, $('why').value.trim()); results(); });
  $('playBtn').addEventListener('click', replay);
  $('scrub').addEventListener('input', function () { clearInterval(timer); $('playBtn').textContent = 'Play'; drawChain(parseInt($('scrub').value, 10)); });
  $('againBtn').addEventListener('click', start);
  $('modelBtn').addEventListener('click', function () { tab('model'); });
  $('tabGame').addEventListener('click', function () { tab('game'); });
  $('tabModel').addEventListener('click', function () { tab('model'); });
  Model.init();
  $('homeBtn').addEventListener('click', home);
  document.querySelectorAll('input[name="mode"]').forEach(function (r) {
    r.addEventListener('change', function () {
      MODE = r.value; $('rulesPlain').hidden = MODE === 'wom'; $('rulesWom').hidden = MODE !== 'wom';
    });
  });
  $('tourBtn').addEventListener('click', tour);
  $('bNext').addEventListener('click', next);
  $('bBack').addEventListener('click', function () { if (B.steps && B.i > 0) tourAt(B.i - 1); });
  $('bClose').addEventListener('click', function () { closeBubble(); B.hintQueue = []; });
  document.addEventListener('keydown', function (e) {
    if ($('bubble').hidden) return;
    if (e.key === 'Escape') { closeBubble(); B.hintQueue = []; }
    else if (B.steps && e.key === 'ArrowRight' && document.activeElement !== $('order')) next();
    else if (B.steps && e.key === 'ArrowLeft' && B.i > 0 && document.activeElement !== $('order')) tourAt(B.i - 1);
  });
  addEventListener('resize', placeBubble);
  addEventListener('scroll', placeBubble, { passive: true });
  try { const s = localStorage.getItem('pubgame.speed'); if (s != null) $('speed').value = s; } catch (e) {}
  $('speed').addEventListener('change', function () { try { localStorage.setItem('pubgame.speed', $('speed').value); } catch (e) {} });
})();
