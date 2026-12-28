// Shared rules for the order book: stages, sizing, message reading, templates, invoice sums.
// No page code here, so it can be tested on its own.
(function (root) {
  const STAGES = [
    { k: 'waitlist', name: 'Interested' },
    { k: 'sized', name: 'Size in' },
    { k: 'unpaid', name: 'Invoice sent' },
    { k: 'paid', name: 'Pre-order paid' },
    { k: 'making', name: 'With tailor' },
    { k: 'checked', name: 'Ready' },
    { k: 'sent', name: 'On the way' },
    { k: 'done', name: 'Delivered' },
  ];
  const SIDE = [
    { k: 'fixing', name: 'Being fixed' },
    { k: 'refund', name: 'Refund due' },
    { k: 'closed', name: 'Closed' },
  ];
  const ALL = STAGES.concat(SIDE);
  const stageName = k => (ALL.find(s => s.k === k) || {}).name || k;

  // Finished trouser measurements in inches, all the way round. A draft until the tailor corrects it.
  const CHART = [
    { size: 30, waist: 31.5, hip: 39.5, thigh: 26, hem: 15.25 },
    { size: 32, waist: 33.5, hip: 41.5, thigh: 27, hem: 15.5 },
    { size: 34, waist: 35.5, hip: 43.5, thigh: 28, hem: 15.75 },
    { size: 36, waist: 37.5, hip: 45.5, thigh: 29, hem: 16 },
    { size: 38, waist: 39.5, hip: 47, thigh: 29.5, hem: 16.25 },
    { size: 40, waist: 41.5, hip: 49, thigh: 30.5, hem: 16.5 },
  ];

  const STATES = ['Abia', 'Abuja', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'];
  // Suggested fees from GIG's and Fez's quotes on 27 December 2026. Setup can change every fee. The last zone takes all other states.
  const GIG = 'GIG Logistics', FEZ = 'Fez Delivery';
  const ROUTES = {
    Abuja: [{ zone: 'Abuja', fee: 6500, courier: GIG, states: ['Abuja'] }, { zone: 'Borno and Yobe', fee: 10500, courier: GIG, states: ['Borno', 'Yobe'] }, { zone: 'All other states', fee: 9000, courier: GIG }],
    Ibadan: [{ zone: 'Oyo', fee: 6500, courier: GIG, states: ['Oyo'] }, { zone: 'Lagos', fee: 7500, courier: FEZ, states: ['Lagos'] }, { zone: 'Ogun, Osun, Ondo, Ekiti and Edo', fee: 8500, courier: GIG, states: ['Ogun', 'Osun', 'Ondo', 'Ekiti', 'Edo'] }, { zone: 'Abuja and Rivers', fee: 9000, courier: GIG, states: ['Abuja', 'Rivers'] }, { zone: 'All other states', fee: 10500, courier: GIG }],
  };
  // Where GIG lists delivery to the door. '*' is the whole state, apart from towns far from the city.
  const DOOR = { Abuja: '*', Lagos: '*', Ogun: 'abeokuta|sango|ota|ijebu ode', Oyo: 'ibadan', Osun: 'oshogbo|osogbo|ife', Ondo: 'akure', Ekiti: 'ado ekiti|ado', Kwara: 'ilorin', Rivers: 'port harcourt|portharcourt|ph', Edo: 'benin', Delta: 'warri|ughelli|asaba', 'Akwa Ibom': 'uyo|eket', 'Cross River': 'calabar', Abia: 'aba|umuahia', Anambra: 'awka|onitsha', Enugu: 'enugu', Imo: 'owerri', Ebonyi: 'abakaliki', Kaduna: 'kaduna|zaria', Kano: 'kano', Sokoto: 'sokoto', Plateau: 'jos', Niger: 'minna', Nasarawa: 'lafia', Kogi: 'lokoja', Benue: 'makurdi', Bauchi: 'bauchi', Adamawa: 'yola' };
  const FAR = /\b(epe|badagry|gwagwalada|kuje|kwali|abaji|bwari)\b/;
  const place = o => [o.city, o.state].filter(Boolean).filter((x, i, a) => i === 0 || x.toLowerCase() !== a[0].toLowerCase()).join(', ');
  const readState = t => { const s = String(t || '').toLowerCase(); if (/\bfct\b|abuja/.test(s)) return 'Abuja'; return STATES.find(x => new RegExp('\\b' + x.toLowerCase() + '\\b').test(s)) || ''; };
  // Fee, courier, and door or collection for one buyer. how is '' until the city is known.
  function route(o, S) {
    if (!o.state) return null;
    const from = ROUTES[S.sendFrom] ? S.sendFrom : 'Abuja', z = ROUTES[from].find(r => !r.states || r.states.includes(o.state)), own = ((S.fees || {})[from] || {})[z.zone];
    const c = String(o.city || '').toLowerCase().replace(/[^a-z]+/g, ' ').trim(), d = DOOR[o.state];
    const listed = !!c && !FAR.test(c) && !!d && (d === '*' || new RegExp('\\b(' + d + ')\\b').test(c));
    const how = o.door || (z.courier !== GIG ? 'door' : c ? (listed ? 'door' : 'centre') : '');
    return { zone: z.zone, fee: own != null && own !== '' ? +own : z.fee, courier: z.courier, how, checked: !!o.door || z.courier !== GIG || listed };
  }
  const howText = (o, r) => !r || !r.how ? '' : r.how === 'door' ? 'To your door with ' + r.courier : 'You collect it from the ' + r.courier + ' centre nearest to you' + (o.centre ? ': ' + o.centre : ', not at your door');

  const DEFAULTS = {
    brand: 'Wexley', whatsapp: '', price: null, payPlan: 'full', depositPct: 70, payHours: 48,
    makeDays: null, selling: false, closes: '2027-01-10',
    colours: ['Black', 'Navy', 'Brown', 'Beige', 'Cream', 'Charcoal'],
    account: { bank: 'Moniepoint', number: '', name: '' }, payLink: '',
    sendFrom: 'Abuja', fees: {},
    chart: CHART, chartChecked: false, tpl: {}, lastInvoice: 0,
    terms: [
      'This is a pre-order. Each pair is cut to the measurements on this invoice after payment.',
      'If we miss the ready date, you can take a full refund, or wait for a new date if you prefer.',
      'If the pair does not match this invoice or has a fault, we fix it, remake it or refund you, and we pay for delivery.',
      'If a measurement you sent was off, we adjust the pair once for free. You pay for delivery.',
      'If the address was wrong or nobody was there, sending the pair again costs the delivery fee.',
      'If you cancel before cutting starts, you get a full refund. After that, we keep only what the fabric and sewing cost.',
    ].join('\n'),
  };
  // Used only by practice orders, so nothing real is needed to try the flow.
  const PRACTICE = {
    price: 45000, makeDays: 14, selling: true, payHours: 48, payPlan: 'full', payLink: '',
    account: { bank: 'Sample Bank', number: '0000000000', name: 'Practice Account' },
  };
  const withDefaults = s => Object.assign({}, DEFAULTS, s || {}, {
    account: Object.assign({}, DEFAULTS.account, (s || {}).account),
    tpl: Object.assign({}, (s || {}).tpl),
  });
  const settingsFor = (s, o) => o && o.practice ? Object.assign({}, withDefaults(s), PRACTICE) : withDefaults(s);

  const num = v => {
    if (v === null || v === undefined || v === '') return null;
    let t = String(v).trim().replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2').replace(/,/g, '').replace(/\s*½/, '.5').replace(/\s*¼/, '.25').replace(/\s*¾/, '.75');
    const fr = t.match(/^(\d+)\s+(\d)\/(\d)/); if (fr) return +fr[1] + fr[2] / fr[3];
    const m = t.match(/\d+(\.\d+)?/); return m ? +m[0] : null;
  };
  const q = n => Math.round(n * 4) / 4;
  const inch = n => n === null || n === undefined ? '' : String(q(n));
  const money = n => n === null || n === undefined || n === '' ? '' : '₦' + Math.round(n).toLocaleString('en-NG');
  const phoneIntl = p => {
    let d = String(p || '').replace(/[^\d+]/g, '');
    if (d.startsWith('+')) d = d.slice(1); else if (d.startsWith('00')) d = d.slice(2);
    if (/^0[789]\d{9}$/.test(d)) d = '234' + d.slice(1);
    else if (/^[789]\d{9}$/.test(d)) d = '234' + d;
    else if (/^2340\d{10}$/.test(d)) d = '234' + d.slice(4);
    return /^\d{10,15}$/.test(d) ? d : '';
  };
  const cleanHandle = h => String(h || '').trim().replace(/^https?:\/\/(www\.)?tiktok\.com\//i, '').replace(/^@/, '').split(/[\s?/]/)[0];
  const first = o => String(o.name || '').trim().split(/\s+/)[0] || (o.handle ? '@' + o.handle : '');
  const label = o => o.name || (o.handle ? '@' + o.handle : o.phone || 'No name yet');
  const pairs = o => (o.items || []).reduce((n, i) => n + (+i.qty || 0), 0);
  const itemText = o => (o.items || []).filter(i => i.qty > 0).map(i => (i.qty > 1 ? i.qty + ' ' : '') + i.colour).join(', ');

  // Base size from two flat widths of a pair that already fits.
  function sizing(o, chart) {
    chart = chart && chart.length ? chart : CHART;
    const w = num(o.waist), h = num(o.hip), t = num(o.thigh);
    if (!w || !h) return null;
    const W = w * 2, H = h * 2, notes = [];
    const pick = (key, v) => { const i = chart.findIndex(r => r[key] >= v - 0.5); return i < 0 ? chart.length : i; };
    const iw = pick('waist', W), ih = pick('hip', H), i = Math.max(iw, ih);
    if (i >= chart.length) return { size: null, notes: ['Bigger than the chart. Send the numbers to the tailor as they are.'] };
    if (W < chart[0].waist - 2.5 && H < chart[0].hip - 3) return { size: null, notes: ['Smaller than the chart. Send the numbers to the tailor as they are.'] };
    const r = chart[i];
    if (ih > iw) notes.push('Cut for the hip, then take the waist in to ' + inch(W) + ' in.');
    if (iw > ih) notes.push('Cut for the waist. The hip can come in to ' + inch(H) + ' in.');
    if (t && t * 2 > r.thigh + 0.5) notes.push('Bigger thigh than the chart: make it at least ' + inch(t * 2) + ' in round.');
    const u = num(o.usual);
    if (u && Math.abs(u - r.size) >= 4) notes.push('The usual size is ' + u + ', so ask for the waist number again before cutting.');
    return { size: r.size, row: r, notes };
  }
  // Range checks for flat widths, in inches.
  const RANGE = { waist: [12, 25], hip: [16, 30], thigh: [9, 18], length: [24, 38] };
  const NAMES = { waist: 'waist', hip: 'hip', thigh: 'thigh', length: 'inside leg' };
  function measureProblems(o) {
    const out = [];
    for (const k in RANGE) {
      const v = num(o[k]); if (v === null) continue;
      const [a, b] = RANGE[k];
      if (k !== 'length' && v > b && v / 2 >= a && v / 2 <= b) out.push('The ' + NAMES[k] + ' (' + inch(v) + ') looks like the full way round. The flat width would be ' + inch(v / 2) + '.');
      else if (v < a || v > b) out.push('Check the ' + NAMES[k] + ': ' + inch(v) + ' in is unusual.');
    }
    return out;
  }
  // Finished thigh, all the way round. A relaxed fit never goes under the chart; a closer fit keeps the buyer's own number.
  function cutThigh(o, chart) {
    const z = sizing(o, chart), own = (num(o.thigh) || 0) * 2;
    return z && z.row && o.fit !== 'Closer' ? Math.max(z.row.thigh, own) : own;
  }
  const isSized = o => !!(num(o.waist) && num(o.hip) && num(o.thigh) && num(o.length) && pairs(o) > 0);
  const missingSize = o => [['waist', 'waist'], ['hip', 'hip'], ['thigh', 'thigh'], ['length', 'inside leg']].filter(([k]) => !num(o[k])).map(x => x[1]).concat(pairs(o) ? [] : ['colour']);

  // Reads a buyer's reply: the filled form, or plain words such as "waist 17, hip 21.5".
  function readMessage(text, colours) {
    const out = {}, cm = /\d\s*cm\b/i.test(text);
    const line = l => { const all = [...text.matchAll(new RegExp('^\\W*' + l + '(?:[^\\S\\n]*\\([^)\\n]*\\))?[^\\S\\n]*[:=-][^\\S\\n]*(.*)$', 'gim'))].map(m => m[1].trim()).filter(Boolean); return all.length ? all[all.length - 1] : ''; };
    const size = l => { let t = line(l); if (num(t) === null) { const m = text.match(new RegExp('\\b' + l + '\\b[^\\d\\n]{0,20}(\\d+(?:[.,]\\d+)?(?:\\s+\\d/\\d|\\s*[½¼¾])?\\s*(?:cm)?)', 'i')); t = m ? m[1] : ''; } return t.replace(/(\d),(\d)/, '$1.$2'); };
    const m = l => { const t = size(l); let v = num(t); if (v && cm && !/\bin(ch(es)?)?\b|"/i.test(t)) v = q(v / 2.54); return v; };
    out.name = line('name'); out.usual = num(size('(?:usual )?size'));
    out.waist = m('waist'); out.hip = m('hips?'); out.thigh = m('thighs?'); out.length = m('(?:inside leg|length|inseam)');
    out.handle = cleanHandle(line('tiktok')); out.phone = line('whatsapp'); out.email = line('e-?mail'); out.city = line('(?:city|town)(?: or town)?'); out.state = readState(line('state')) || readState(line('city')); out.height = line('height');
    const fit = line('fit'); if (fit) out.fit = /clos|slim|straight/i.test(fit) ? 'Closer' : 'Relaxed';
    const cl = line('colou?rs?') || (/our colours are/i.test(text) ? '' : (colours || DEFAULTS.colours).filter(c => new RegExp('\\b' + c + '\\b', 'i').test(text)).join(', '));
    if (cl) {
      const known = colours || DEFAULTS.colours, low = cl.toLowerCase();
      out.items = known.filter(c => low.includes(c.toLowerCase())).map(c => {
        const n = low.match(new RegExp('(\\d+)\\s*(?:x\\s*)?' + c.toLowerCase())); return { colour: c, qty: n ? Math.min(9, +n[1]) : 1 };
      });
    }
    if (/when (?:pre-?)?orders open[^:\n]*:\s*yes/i.test(text)) out.consent = true;
    const found = ['waist', 'hip', 'thigh', 'length'].filter(k => out[k]).length;
    for (const k in out) if (out[k] === '' || out[k] === null || (Array.isArray(out[k]) && !out[k].length)) delete out[k];
    return { found, data: out };
  }
  // One TikTok name per line.
  const readHandles = text => [...new Set(text.split(/[\n,]+/).map(l => l.trim()).filter(l => l && !/\s/.test(l)).map(cleanHandle).filter(h => /^[\w.]{2,30}$/.test(h)))];

  function sums(o, S) {
    const n = pairs(o), r = route(o, S);
    const price = o.price != null && o.price !== '' ? +o.price : S.price;
    const fee = o.fee != null && o.fee !== '' ? +o.fee : r ? r.fee : null;
    const goods = price == null ? null : price * n;
    const total = goods == null || fee == null ? null : goods + fee;
    const dueNow = total == null ? null : S.payPlan === 'deposit' ? Math.round(total * S.depositPct / 100) : total;
    return { n, price, fee, goods, total, dueNow, balance: total == null ? null : total - dueNow };
  }
  const paidTotal = o => (o.payments || []).reduce((a, p) => a + (+p.amount || 0), 0);
  // What still has to be filled in before an invoice can be made.
  function invoiceNeeds(o, S) {
    const s = sums(o, S), out = [];
    if (!o.name) out.push("the buyer's name");
    if (!isSized(o)) out.push(missingSize(o).join(', '));
    if (s.price == null) out.push('your price (Setup)');
    if (!o.state) out.push("the buyer's state");
    if (!o.city) out.push("the buyer's city");
    if (!(S.account.number && S.account.bank) && !S.payLink) out.push('your bank account number (Setup)');
    if (!S.makeDays) out.push('days to make a pair (Setup)');
    return out;
  }
  function makeInvoice(o, S, no, now) {
    const s = sums(o, S), r = route(o, S);
    return { no, at: now, items: (o.items || []).filter(i => i.qty > 0).map(i => ({ colour: i.colour, qty: i.qty })), price: s.price, fee: s.fee, zone: place(o), how: howText(o, r), courier: r ? r.courier : '', total: s.total, dueNow: s.dueNow, balance: s.balance,
      account: S.account, payLink: S.payLink || '', makeDays: S.makeDays, payBy: new Date(new Date(now).getTime() + S.payHours * 36e5).toISOString(),
      size: (sizing(o, S.chart) || {}).size || null, waist: num(o.waist), hip: num(o.hip), thigh: cutThigh(o, S.chart) / 2, length: num(o.length), fit: o.fit || 'Relaxed', name: o.name, phone: o.phone || '', terms: S.terms };
  }
  const invoiceChanged = (o, S) => { if (!o.inv) return false; const a = makeInvoice(o, S, o.inv.no, o.inv.at), k = ['items', 'price', 'fee', 'zone', 'how', 'total', 'dueNow', 'waist', 'hip', 'thigh', 'length', 'fit', 'name', 'account', 'payLink'];
    const sort = v => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().map(x => [x, v[x]]) : v;
    return k.some(x => JSON.stringify(Array.isArray(a[x]) ? a[x].map(sort) : sort(a[x])) !== JSON.stringify(Array.isArray(o.inv[x]) ? o.inv[x].map(sort) : sort(o.inv[x]))); };
  const nextInvoiceNo = (orders, S) => 1 + Math.max(+S.lastInvoice || 0, 0, ...orders.filter(o => !o.practice && o.inv).map(o => +(String(o.inv.no).match(/(\d+)$/) || [0, 0])[1]));
  const invoiceCode = (n, S) => (S.brand || 'IN').replace(/[^a-z]/gi, '').slice(0, 2).toUpperCase() + '-' + String(n).padStart(4, '0');

  const day = d => d ? new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
  const longDay = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString(); };
  const hoursSince = (d, now) => d ? (new Date(now || Date.now()) - new Date(d)) / 36e5 : 0;

  // How a buyer measures, and a form they can copy, fill in and send back. readMessage understands the filled form.
  const howTo = S => `Take a pair that already fits you, not stretchy jeans. Lay it flat, zipped and buttoned, and measure in inches:

1. Waist: straight across the top
2. Hip: across the widest part
3. Thigh: across one leg, just below the crotch
4. Inside leg: from the crotch down to the hem

Our colours are ${S.colours.slice(0, -1).join(', ')}${S.colours.length > 1 ? ' and ' : ''}${S.colours.slice(-1)}. Relaxed fit has more room in the thigh. Closer fit stays near your own pair.

Copy this, fill it in and send it back:

Name:
Colour:
Fit (relaxed or closer):
Usual size:
Waist:
Hip:
Thigh:
Inside leg:
State:
City:`;
  const T = {
    comment: { name: 'Reply under the comment', text: "You're on it. Send me 2027 in a message and I'll show you how to pre-order a pair in your size." },
    ask: { name: 'Ask for the size', text: "Hi {first}, it's {brand}. Thanks for commenting 2027.\n\nThese are pre-orders, so your pair is made after you order it. To make trousers that fit you, I need four measurements. There's nothing to pay yet.\n\n{how}\n\n{after}{reach}" },
    askagain: { name: 'Ask once more', text: "Hi {first}, I can still take your {brand} pre-order. I only need your four measurements and your colour. Should I send the steps again?\n\nIf you'd rather not, tell me and I'll stop messaging." },
    onlist: { name: 'Confirm the size', text: "Thank you {first}, I have your size.\n\nColour: {items}\nSize: about {size}\n\nI'll message you here when pre-orders open, with the price and the ready date. Please save this number so the message reaches you. Tell me any time if you'd rather I stop." },
    open: { name: 'Offer the pre-order', text: "Hi {first}, pre-orders are open. Yours would be {items}, about size {size}, cut to the numbers you sent.\n\nPrice: {price} a pair\n{deliveryline}Payment: {payplan}\nReady: {days} days after you pay\n\nThree things to know before you pay:\n\n1. This is a pre-order. I have your pair made after you pay, and I send you a photo of it before it goes out.\n2. The outfit pictures on my page are AI. They show the style, not your exact pair.\n3. If your pair isn't ready by the date on your receipt, you can have all your money back.\n\nDo you want yours? {placeask}" },
    invoice: { name: 'Send the invoice', text: "Here's your pre-order invoice, {first}.\n\nInvoice {invoice}\n{lines}\nDelivery to {zone}: {delivery}\n{door}\nTotal: {total}\n{duelines}\nYour size: waist {waist}, hip {hip}, thigh {thigh}, inside leg {length} (inches, all the way round except the leg)\nFit: {fit}\nReady: {days} days after you pay, or you can have all your money back\n\n{pay}\nPlease write {invoice} as the reference, so I can find your payment.\n\nPlease check the size and colour first. I'll hold your place until {payby} and confirm here once the money arrives." },
    remind: { name: 'Payment reminder', text: "Hi {first}, I'm holding your {items} pre-order until {payby}. Invoice {invoice} is {due}. Do you still want the pair? If you've paid already, tell me the time and the name on the account, and I'll look for it." },
    release: { name: 'Pre-order cancelled', text: "Hi {first}, I haven't seen a payment for invoice {invoice}, so I've cancelled that pre-order. Your size is saved. Tell me if you still want a pair and I'll send a new invoice. Please don't pay the old invoice." },
    paid: { name: 'Payment received', text: "Payment received, thank you {first}. {amount} for invoice {invoice}. Your pre-order is confirmed.\n\nYour pair will be ready by {ready}. I'll send you a photo before it goes out. If it isn't ready by then, you can have all your money back." },
    tailor: { name: 'Sheet for the tailor', text: "ORDER {invoice}\n{lines2}\nBase size: {size}\nFinished measurements, in inches:\nWaist {waist} round\nHip {hip} round\nThigh {thighcut} round\nHem {hem} round\nInside leg {length}\nFit: {fit}\n{notes}\nReady by: {tailorby}\nPlease leave spare seam in the waist and hem." },
    late: { name: "We're late", text: "Hi {first}, your trousers need longer than I promised, and I'm sorry. The new date is {ready}. Would you like to wait, or have a full refund?" },
    balance: { name: 'Ask for the balance', text: "Hi {first}, your pair is finished and checked. Here's a photo.\n\nThe balance on invoice {invoice} is {balance}.\n{pay}\nI'll send it out as soon as the balance arrives." },
    ready: { name: 'Pair is ready', text: "Hi {first}, your pair is finished and checked against your numbers. Here's a photo.\n\n{addressask}" },
    sent: { name: 'On the way', text: "Hi {first}, your trousers are on the way with {courier}.\n{waybill}\n{arrive} Tell me when you have the pair." },
    fitcheck: { name: 'How does it fit?', text: "Hi {first}, how do they fit? Check the waist, the thigh and the length while you're standing.\n\nIf anything is off, tell me as soon as you can and I'll sort it out." },
    photo: { name: 'Ask for a photo', text: "Glad they fit, {first}. If you're happy to, send me a photo wearing them. Is it OK if I post it on the page? You can leave your face out." },
    fixours: { name: 'Our mistake', text: "I'm sorry {first}, that's on us. The pair should match your invoice.\n\nI'll fix it or make it again, and I'll pay for delivery both ways. If you'd rather have your money back, tell me and I'll refund you in full." },
    fixbuyer: { name: 'Measurement was off', text: "Thanks for checking, {first}. The pair matches the numbers we agreed, but we can still make it right.\n\nI'll adjust it once for free. You only pay for delivery. Send me the new measurement and I'll book the pickup." },
    refund: { name: 'Refund agreed', text: "Hi {first}, I'll refund {refund} for invoice {invoice}. Please send me the account number, bank and account name to pay it to. I'll message you as soon as it's sent." },
    refunded: { name: 'Refund sent', text: "Hi {first}, I've sent your refund of {refund} for invoice {invoice}. Please check your account and tell me if it hasn't arrived by tomorrow." },
    removed: { name: 'Details deleted', text: "Done, {first}. I won't message you again, and I've deleted your details. Thanks for your interest." },
  };
  const FIXED_KEYS = ['tailor'];
  // The messages in the order they get used, with when to send each one.
  const FLOW = [
    ['Getting their size', [['comment', 'Under their 2027 comment'], ['ask', 'When they message you'], ['askagain', 'After two days with no size. Send it once'], ['onlist', 'When all four numbers are in, if pre-orders are not open yet']]],
    ['Taking the pre-order', [['open', 'Before any payment, to everyone who has sent a size'], ['invoice', 'When they say yes'], ['remind', 'After a day with no payment'], ['release', 'When the time on the invoice has run out'], ['paid', 'When the money shows in your bank app']]],
    ['Making the pair', [['tailor', 'To the tailor, once the pair is paid for'], ['late', 'As soon as you know the date will slip'], ['balance', 'Only if you took part of the payment first'], ['ready', 'When you have checked the pair']]],
    ['Delivery', [['sent', 'When the courier has it'], ['fitcheck', 'The day it arrives'], ['photo', 'A day later, if they like it']]],
    ['When something goes wrong', [['fixours', "The pair doesn't match the invoice"], ['fixbuyer', 'The pair matches, but a number they sent was off'], ['refund', 'When you agree to give the money back'], ['refunded', 'When you have sent it'], ['removed', 'When they ask you to stop and delete their details']]],
  ];

  const payText = S => {
    const a = S.account, out = [];
    if (a.number && a.bank) out.push('Pay by transfer to:\n' + a.bank + '\n' + a.number + '\n' + a.name);
    if (S.payLink) out.push((out.length ? 'Or pay' : 'Pay') + ' with this link: ' + S.payLink);
    return out.join('\n\n');
  };
  // Days kept back from the tailor's date to check the pair and fix small faults.
  const tailorGap = o => Math.min(4, Math.floor(((o.inv && o.inv.makeDays) || 0) / 3));
  // Fills one template. Anything not known yet comes back in `missing`.
  function fill(key, o, S) {
    const s = sums(o, S), z = sizing(o, S.chart), inv = o.inv, rt = route(o, S), missing = [];
    const t = (S.tpl && S.tpl[key]) || T[key].text;
    const lines = inv ? inv.items : (o.items || []);
    const price = inv ? inv.price : s.price;
    const paySource = inv ? { account: inv.account, payLink: inv.payLink } : S;
    const balance = inv ? inv.total - paidTotal(o) : null;
    const round = v => num(v) ? inch(num(v) * 2) : '';
    const v = {
      first: first(o) || 'there', brand: S.brand, items: itemText(o), size: z && z.size ? z.size : z ? 'your own numbers' : '', price: money(price),
      how: howTo(S), after: afterSize(S), payplan: payPlan(S), reach: !o.phone && S.whatsapp ? "\n\nIf it's easier, message me on WhatsApp: " + S.whatsapp + '.' : '',
      days: inv ? inv.makeDays : S.makeDays, invoice: inv ? inv.no : o.released || '', zone: inv ? inv.zone : place(o), door: inv ? inv.how : howText(o, rt), deliveryline: rt && o.city ? 'Delivery to ' + place(o) + ': ' + money(s.fee) + '\n' + howText(o, rt) + '\n' : '',
      placeask: rt && o.city ? "If yes, I'll send your invoice." : 'If yes, tell me your state and city so I can add delivery.',
      addressask: rt && rt.how === 'centre' ? "You'll collect it from the " + rt.courier + ' centre' + (o.centre ? ' at ' + o.centre : ' nearest to ' + (o.city || 'you')) + '. Please send a phone number you will answer' + (o.phone ? ', or tell me if this one is right: ' + o.phone : '') + '.' : o.address ? 'Please check the delivery address, and that the rider can call this number:\n' + [o.address, place(o), o.phone].filter(Boolean).join('\n') : 'Please send your full address in ' + (place(o) || 'your city') + ', a landmark, and a phone number you will answer.',
      waybill: o.tracking ? (/fez/i.test(o.courier || '') ? 'Order ID: ' : 'Waybill number: ') + o.tracking + '\n' : '',
      arrive: rt && rt.how === 'centre' ? 'Collect it from the ' + rt.courier + ' centre' + (o.centre ? ' at ' + o.centre : ' nearest to you') + ' with this number. Please go within 3 working days, because they charge a daily fee after that.' : 'Please keep your phone on for the rider.',
      lines: lines.filter(i => i.qty > 0).map(i => i.qty + ' x ' + i.colour + ' trousers: ' + money(price * i.qty)).join('\n'),
      lines2: lines.filter(i => i.qty > 0).map(i => i.qty + ' x ' + i.colour).join('\n'),
      delivery: inv ? (inv.fee ? money(inv.fee) : 'free') : money(s.fee), total: inv ? money(inv.total) : money(s.total),
      due: inv ? money(Math.max(0, inv.dueNow - paidTotal(o))) : '', balance: balance === null ? '' : money(balance),
      duelines: inv && inv.balance ? 'Pay now: ' + money(inv.dueNow) + '\nBefore delivery: ' + money(inv.balance) + '\n' : '',
      waist: round(o.waist), hip: round(o.hip), thigh: inch(cutThigh(o, S.chart)), length: inch(num(o.length)), fit: o.fit || 'Relaxed',
      thighcut: inch(cutThigh(o, S.chart)), hem: z && z.row ? inch(z.row.hem) : 'as agreed',
      notes: z && z.notes.length ? z.notes.join('\n') : '', tailorby: o.readyBy ? day(addDays(o.readyBy, -tailorGap(o))) : '',
      pay: payText(paySource), payby: inv ? day(inv.payBy) + ', ' + new Date(inv.payBy).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '',
      amount: money(paidTotal(o)), ready: day(o.readyBy), 
      courier: o.courier, refund: money(o.refund),
    };
    const nice = { size: 'the size', items: 'the colour', price: 'your price', days: 'days to make a pair', pay: 'your bank account', ready: 'the ready date', courier: 'the courier', refund: 'the refund amount', zone: 'where it is going' };
    let text = t.replace(/\{(\w+)\}/g, (m, k) => {
      if (!(k in v)) return m;
      if (v[k] === '' || v[k] === null || v[k] === undefined) { if (nice[k]) { missing.push(nice[k]); return '[' + nice[k] + ']'; } return ''; }
      return String(v[k]);
    });
    text = text.replace(/\n{3,}/g, '\n\n').replace(/([^.])\.\./g, '$1.').trim();
    return { text, missing };
  }

  const afterSize = S => S.selling ? "Once I have them, I'll send you the price and the ready date." : 'Is it OK if I message you when pre-orders open?';
  const payPlan = S => S.payPlan === 'deposit' ? S.depositPct + '% when you order, and the rest before delivery' : 'in full when you order';
  // One message with the buyer's details left as [gaps], for reading or copying without an order.
  function blank(key, S) {
    const v = { first: '[name]', brand: S.brand, how: howTo(S), after: afterSize(S), payplan: payPlan(S), reach: '', items: '[colour]', size: '[size]', price: money(S.price) || '[your price]', days: S.makeDays || '[days to make a pair]', invoice: '[invoice number]',
      deliveryline: 'Delivery to [city]: [fee]\n', placeask: 'If yes, tell me your state and city so I can add delivery.', lines: '[number] x [colour] trousers: [amount]', lines2: '[number] x [colour]', zone: '[city]', delivery: '[fee]', door: '[to your door, or the centre to collect from]', total: '[total]',
      duelines: S.payPlan === 'deposit' ? 'Pay now: [amount]\nBefore delivery: [amount]\n' : '', waist: '[waist]', hip: '[hip]', thigh: '[thigh]', thighcut: '[thigh]', length: '[inside leg]', hem: '[hem]', fit: '[fit]', notes: '', tailorby: '[date]', pay: payText(S) || '[your bank account]', payby: '[day and time]', due: '[amount]', amount: '[amount]', ready: '[date]', balance: '[amount]',
      addressask: 'Please send your full address, a landmark, and a phone number you will answer.', courier: '[courier]', waybill: 'Waybill number: [number]\n', arrive: 'Please keep your phone on for the rider.', refund: '[amount]' };
    return ((S.tpl && S.tpl[key]) || T[key].text).replace(/\{(\w+)\}/g, (m, k) => k in v ? String(v[k]) : m).replace(/\n{3,}/g, '\n\n').trim();
  }
  const doorTowns = state => !DOOR[state] || DOOR[state] === '*' ? [] : DOOR[state].split('|').filter(t => !['ph', 'portharcourt', 'ado', 'oshogbo'].includes(t)).map(t => t.replace(/\b\w/g, c => c.toUpperCase()));

  // What needs doing on one order. level 2 = act now, 1 = your next step, 0 = waiting.
  function todo(o, S, now) {
    now = now || Date.now(); const sent = o.sent || {}, h = k => hoursSince(sent[k], now), at = hoursSince(o.stageAt, now);
    switch (o.stage) {
      case 'waitlist':
        if (isSized(o)) return [1, 'Mark the size as in'];
        if (!sent.ask) return [1, 'Ask for the size'];
        if (!sent.askagain && h('ask') > 48) return [1, 'No size yet. Ask once more'];
        return [0, sent.askagain ? 'Asked twice. Leave it now' : 'Waiting for the size'];
      case 'sized':
        if (!S.selling) return sent.onlist ? [0, 'Waiting for pre-orders to open'] : [1, 'Confirm the size'];
        if (o.released) return sent.release ? [0, 'Pre-order cancelled. The size is saved'] : [1, 'Tell them the pre-order is cancelled'];
        return sent.open ? [1, 'Make the invoice when they say yes'] : [1, 'Offer the pre-order'];
      case 'unpaid': {
        const over = new Date(now) > new Date(o.inv.payBy);
        if (invoiceChanged(o, S)) return [2, 'Details changed. Update the invoice'];
        if (over) return [2, 'Not paid in time. Cancel the pre-order'];
        if (!sent.invoice) return [1, 'Send the invoice'];
        if (!sent.remind && h('invoice') > 24) return [2, 'Not paid yet. Send a reminder'];
        return [0, 'Waiting for payment until ' + day(o.inv.payBy)];
      }
      case 'paid': return sent.paid ? [1, 'Send the sheet to the tailor'] : [1, 'Confirm the payment'];
      case 'making': {
        const left = (new Date(o.readyBy) - new Date(now)) / 864e5;
        if (left < 0) return [2, 'Late. Agree a new date'];
        if (left < tailorGap(o) + 1) return [2, 'Collect from the tailor. Due ' + day(o.readyBy)];
        return [0, 'With the tailor. Due ' + day(o.readyBy)];
      }
      case 'checked': return o.inv && o.inv.total - paidTotal(o) > 0 ? [1, 'Ask for the balance of ' + money(o.inv.total - paidTotal(o))] : [1, 'Book the delivery'];
      case 'sent': return at > 72 ? [2, 'Sent 3 days ago. Did it arrive?'] : sent.sent ? [0, 'On the way'] : [1, 'Send the tracking'];
      case 'done': return !sent.fitcheck ? [1, 'Ask how they fit'] : !sent.photo && h('fitcheck') > 24 ? [1, 'Ask for a photo'] : [0, 'Finished'];
      case 'fixing': return !sent[o.fault === 'ours' ? 'fixours' : 'fixbuyer'] ? [1, 'Answer about the fit'] : at > 24 * 7 ? [2, 'Being fixed for over a week'] : [0, 'Being fixed'];
      case 'refund': return [2, 'Refund ' + (money(o.refund) || '') + ' is due'];
      default: return [0, 'Closed'];
    }
  }
  const api = { STATES, ROUTES, GIG, FEZ, place, route, howText, STAGES, SIDE, ALL, stageName, CHART, DEFAULTS, PRACTICE, withDefaults, settingsFor, num, inch, money, phoneIntl, cleanHandle, first, label, pairs, itemText, sizing, cutThigh, measureProblems, isSized, missingSize, readMessage, readHandles, sums, paidTotal, invoiceNeeds, makeInvoice, invoiceChanged, nextInvoiceNo, invoiceCode, day, longDay, addDays, hoursSince, T, FIXED_KEYS, FLOW, blank, doorTowns, fill, todo, howTo, payText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Core = api;
})(typeof window !== 'undefined' ? window : globalThis);
