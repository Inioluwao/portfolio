// Shared rules for the order book: stages, sizing, message reading, templates, invoice sums.
// No page code here, so it can be tested on its own.
(function (root) {
  const STAGES = [
    { k: 'waitlist', name: 'Picking a colour' },
    { k: 'sizing', name: 'Picking a size' },
    { k: 'sized', name: 'Giving their location' },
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
  // Each letter covers one or two waist numbers. The waist number is the one on trousers the buyer wears now.
  const CHART = [
    { size: 30, letter: 'S', waist: 31.5, hip: 39.5, thigh: 26, hem: 15.25 },
    { size: 32, letter: 'M', waist: 33.5, hip: 41.5, thigh: 27, hem: 15.5 },
    { size: 34, letter: 'M', waist: 35.5, hip: 43.5, thigh: 28, hem: 15.75 },
    { size: 36, letter: 'L', waist: 37.5, hip: 45.5, thigh: 29, hem: 16 },
    { size: 38, letter: 'L', waist: 39.5, hip: 47, thigh: 29.5, hem: 16.25 },
    { size: 40, letter: 'XL', waist: 41.5, hip: 49, thigh: 30.5, hem: 16.5 },
    { size: 42, letter: 'XL', waist: 43.5, hip: 51, thigh: 31.5, hem: 16.75 },
    { size: 44, letter: 'XXL', waist: 45.5, hip: 53, thigh: 32.5, hem: 17 },
  ];
  const LETTERS = ['S', 'M', 'L', 'XL', 'XXL'];
  // A chart saved before the letters existed keeps its numbers and gains the letters and the bigger sizes.
  const fullChart = saved => {
    if (!Array.isArray(saved) || !saved.length) return CHART;
    const near = n => CHART.reduce((a, b) => Math.abs(b.size - n) < Math.abs(a.size - n) ? b : a).letter;
    const mine = saved.map(r => r.letter ? r : Object.assign({}, r, { letter: near(r.size) }));
    return mine.concat(CHART.filter(r => !mine.some(m => +m.size === r.size) && r.size > Math.max(...mine.map(m => +m.size)))).sort((a, b) => a.size - b.size);
  };
  // What each letter covers, for the buyer's chart: waist number and hips measured on the body.
  const EASE = { waist: 1, hip: 4.5 };
  function letterChart(chart) {
    let hip = 0;
    return LETTERS.map(l => { const r = chart.filter(x => x.letter === l); if (!r.length) return null; const to = Math.round(r[r.length - 1].hip - EASE.hip + 1), out = { letter: l, from: r[0].size - (l === 'S' ? 1 : 0), to: +r[r.length - 1].size + 1, hipFrom: hip ? hip + 1 : to - 2, hipTo: to }; hip = to; return out; }).filter(Boolean);
  }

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
    makeDays: null, selling: false, product: 'Gurkha trousers', closes: '2027-01-10',
    colours: ['Black', 'Navy', 'Brown', 'Beige', 'Cream', 'Charcoal'],
    account: { bank: 'Moniepoint', number: '', name: '' }, payLink: '',
    sendFrom: 'Abuja', fees: {},
    chart: CHART, chartChecked: false, tpl: {}, lastInvoice: 0,
    tailorNotes: 'Gurkha waistband: a wide band that wraps across the front and closes with side buckles.\nNo belt loops.\nLeave spare seam in the waist and hem.',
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
    tpl: Object.assign({}, (s || {}).tpl), chart: fullChart((s || {}).chart),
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

  // Height in inches from "5'10", "5 ft 10", "5.10", "178 cm" or "1.78 m".
  function heightIn(v) {
    const t = String(v == null ? '' : v).toLowerCase().replace(/[’′`]/g, "'").replace(/[”″]/g, '"').replace(/,/g, '.'); let m;
    if ((m = t.match(/\b(1[2-9]\d|2[0-2]\d)(?:\.\d+)?\s*(?:cm)?\b/))) return +m[1] / 2.54;
    if ((m = t.match(/\b([4-7])\s*(?:'|ft|feet|foot)\s*(?:and\s*)?(\d{1,2})?/)) || (m = t.match(/\b([4-7])[. ](\d{1,2})\b/)) || (m = t.match(/^\s*([4-7])\s*$/))) { const i = +(m[2] || 0); return i < 12 ? +m[1] * 12 + i : null; }
    if ((m = t.match(/\b([12]\.\d{1,2})\s*m?\b/)) && +m[1] >= 1.2 && +m[1] <= 2.2) return +m[1] * 100 / 2.54;
    return null;
  }
  // A full length trouser: crotch height is about 48% of height, less 2 inches for the crotch and the hem.
  const legFromHeight = v => { const h = heightIn(v); return h ? q(h * 0.481 - 2) : null; };

  /* How we know the size:
     'chart' a letter, with the waist number and height; 'body' two photos and a string; 'pair' a pair that fits, measured flat.
     Orders from before the letters hold flat numbers only, so they count as 'pair'. */
  const sizeBy = o => o.sizeBy || (['waist', 'hip', 'thigh'].some(k => num(o[k])) ? 'pair' : o.letter ? 'chart' : num(o.stringWaist) || num(o.photoWaist) ? 'body' : '');
  const BY = { chart: 'Letter size', body: 'Photos and string', pair: 'A pair that fits' };
  // The finished trousers in inches, all the way round (inside leg straight), plus the nearest chart row.
  function sizing(o, chart) {
    chart = chart && chart.length ? chart : CHART;
    const by = sizeBy(o), leg = num(o.length), notes = [], u = num(o.usual);
    if (by === 'chart') {
      const rows = chart.filter(r => r.letter === o.letter); if (!rows.length) return null;
      const r = (u && rows.find(x => x.size >= u - 0.5)) || rows[rows.length - 1], length = leg || legFromHeight(o.height);
      if (!u) notes.push('No waist number yet, so this is the biggest ' + o.letter + '. Ask for it before cutting.');
      if (length && !leg) notes.push('Inside leg worked out from the height. Leave extra in the hem.');
      return { by, size: r.size, letter: o.letter, row: r, notes, waist: u ? q(u + r.waist - r.size) : r.waist, hip: r.hip, thigh: r.thigh, hem: r.hem, length };
    }
    if (by === 'body') {
      const w = num(o.stringWaist) || num(o.photoWaist), h = num(o.stringHip) || num(o.photoHip); if (!w || !h) return null;
      const W = q(w + EASE.waist), H = q(h + EASE.hip), r = chart.find(x => x.waist >= W - 0.5 && x.hip >= H - 0.5), length = leg || num(o.photoLeg) || legFromHeight(o.height);
      if (!r) notes.push('Outside the chart. Send the numbers to the tailor as they are.');
      if (length && !leg) notes.push('Inside leg worked out from the ' + (num(o.photoLeg) ? 'photo' : 'height') + '. Leave extra in the hem.');
      return { by, size: r ? r.size : null, letter: r ? r.letter : '', row: r, notes, waist: W, hip: H, thigh: r ? r.thigh : q(H * 0.64), hem: r ? r.hem : null, length };
    }
    const w = num(o.waist), h = num(o.hip), t = num(o.thigh); if (!w || !h) return null;
    const W = w * 2, H = h * 2, own = (t || 0) * 2;
    const out = (r, more) => Object.assign({ by: 'pair', size: r ? r.size : null, letter: r ? r.letter : '', row: r, notes, waist: W, hip: H, thigh: r && o.fit !== 'Closer' ? Math.max(r.thigh, own) : own, hem: r ? r.hem : null, length: leg }, more);
    const pick = (key, v) => { const i = chart.findIndex(r => r[key] >= v - 0.5); return i < 0 ? chart.length : i; };
    const iw = pick('waist', W), ih = pick('hip', H), i = Math.max(iw, ih);
    if (i >= chart.length) { notes.push('Bigger than the chart. Send the numbers to the tailor as they are.'); return out(null); }
    if (W < chart[0].waist - 2.5 && H < chart[0].hip - 3) { notes.push('Smaller than the chart. Send the numbers to the tailor as they are.'); return out(null); }
    const r = chart[i];
    if (ih > iw) notes.push('Cut for the hip, then take the waist in to ' + inch(W) + ' in.');
    if (iw > ih) notes.push('Cut for the waist. The hip can come in to ' + inch(H) + ' in.');
    if (own && own > r.thigh + 0.5) notes.push('Bigger thigh than the chart: make it at least ' + inch(own) + ' in round.');
    if (u && Math.abs(u - r.size) >= 4) notes.push('The usual size is ' + u + ', so ask for the waist number again before cutting.');
    return out(r);
  }

  /* ---------- sizing from two photos ----------
     Every point is in photo pixels. The paper is on the wall behind the buyer, so it looks smaller than the body does;
     the distance corrects for that. Their height gives a second scale, and the two have to agree. */
  const SHEETS = { a4: { name: 'A4 sheet, long side', cm: 29.7 }, naira: { name: '₦1,000 note, long side', cm: 15.1 } };
  const PHOTO = { wall: { front: 12, side: 25 }, clothes: 0.8, waist: 1.047, hip: 1.07, differ: 0.05 };
  const ellipse = (a, b) => { a /= 2; b /= 2; return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); };
  const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function photoScale(p, view, opt) {
    const D = opt.distance || 300, paper = p.top && p.bottom && gap(p.top, p.bottom) > 0 ? (SHEETS[opt.sheet] || SHEETS.a4).cm / gap(p.top, p.bottom) * D / (D + PHOTO.wall[view]) : null;
    const h = heightIn(opt.height), body = h && p.head && p.floor && gap(p.head, p.floor) > 0 ? h * 2.54 / gap(p.head, p.floor) : null;
    return { cm: paper && body ? (paper + body) / 2 : paper || body, differ: paper && body ? Math.abs(paper / body - 1) : 0, paper, body };
  }
  function fromPhotos(front, side, opt) {
    const f = photoScale(front, 'front', opt), s = photoScale(side, 'side', opt), problems = [];
    const has = (p, a, b) => p[a] && p[b], wide = (p, a, b, k) => gap(p[a], p[b]) * k - PHOTO.clothes;
    if (!f.cm || !s.cm || !has(front, 'waistA', 'waistB') || !has(front, 'hipA', 'hipB') || !has(side, 'waistA', 'waistB') || !has(side, 'hipA', 'hipB')) return null;
    for (const [n, k] of [['front', f], ['side', s]]) if (k.differ > PHOTO.differ) problems.push('In the ' + n + ' photo, the paper and their height disagree by ' + Math.round(k.differ * 100) + '%. Check those points, or ask for the photo again.');
    const r = v => Math.round(v / 2.54 * 2) / 2;
    return { waist: r(PHOTO.waist * ellipse(wide(front, 'waistA', 'waistB', f.cm), wide(side, 'waistA', 'waistB', s.cm))), hip: r(PHOTO.hip * ellipse(wide(front, 'hipA', 'hipB', f.cm), wide(side, 'hipA', 'hipB', s.cm))),
      leg: front.crotch && front.floor ? q((front.floor.y - front.crotch.y) * f.cm / 2.54 - 2) : null, problems };
  }
  // Range checks for flat widths, in inches.
  const RANGE = { waist: [12, 25], hip: [16, 30], thigh: [9, 18], length: [24, 38] };
  const NAMES = { waist: 'waist', hip: 'hip', thigh: 'thigh', length: 'inside leg' };
  function measureProblems(o, chart) {
    const out = [], by = sizeBy(o), u = num(o.usual);
    if (by === 'chart') {
      const row = letterChart(chart && chart.length ? chart : CHART).find(r => r.letter === o.letter);
      if (!u) out.push('They gave a letter but no waist number. Ask for the number on trousers that fit them now.');
      else if (row && (u < row.from - 0.5 || u > row.to + 0.5)) out.push('A waist of ' + u + ' isn\u2019t ' + aLetter(o.letter) + ', which covers ' + row.from + ' to ' + row.to + '. Ask which one is right.');
    }
    if (by === 'body') {
      const s = num(o.stringWaist), p = num(o.photoWaist), sh = num(o.stringHip), ph = num(o.photoHip);
      if (s && p && Math.abs(s - p) > 2) out.push('The string says a ' + inch(s) + ' in waist and the photos say ' + inch(p) + '. Ask them to measure with the string again.');
      if (sh && ph && Math.abs(sh - ph) > 2.5) out.push('The string says ' + inch(sh) + ' in hips and the photos say ' + inch(ph) + '. Ask them to measure with the string again.');
      if (s && u && (s < u - 1.5 || s > u + 4)) out.push('A ' + inch(s) + ' in string waist doesn\u2019t fit with size ' + u + ' trousers. Ask which one is right.');
      for (const [v, a, b, n] of [[s || p, 25, 52, 'waist'], [sh || ph, 31, 58, 'hips']]) if (v && (v < a || v > b)) out.push('Check the ' + n + ': ' + inch(v) + ' in is unusual.');
    }
    const h = heightIn(o.height); if (h && (h < 56 || h > 82)) out.push('Check the height: ' + o.height + ' is unusual.');
    if (by !== 'pair') return out;
    for (const k in RANGE) {
      const v = num(o[k]); if (v === null) continue;
      const [a, b] = RANGE[k];
      if (k !== 'length' && v > b && v / 2 >= a && v / 2 <= b) out.push('The ' + NAMES[k] + ' (' + inch(v) + ') looks like the full way round. The flat width would be ' + inch(v / 2) + '.');
      else if (v < a || v > b) out.push('Check the ' + NAMES[k] + ': ' + inch(v) + ' in is unusual.');
    }
    return out;
  }
  const aLetter = l => (/^[SMLX]/.test(l) && l !== '' ? 'an ' : 'a ') + l;
  const missingSize = o => {
    const by = sizeBy(o), out = [], h = num(o.length) || legFromHeight(o.height);
    if (by === 'pair') out.push(...[['waist', 'waist'], ['hip', 'hip'], ['thigh', 'thigh'], ['length', 'inside leg']].filter(([k]) => !num(o[k])).map(x => x[1]));
    else if (by === 'chart') { if (!o.letter) out.push('size'); if (!h) out.push('height'); }
    else if (by === 'body') { if (!num(o.stringWaist)) out.push('string waist'); if (!num(o.stringHip) && !num(o.photoHip)) out.push('hips'); if (!h && !num(o.photoLeg)) out.push('height'); }
    else out.push('size');
    return pairs(o) ? out : ['colour'].concat(out);
  };
  const isSized = o => !missingSize(o).length;
  // The buyer's three steps. needStep is the first one with something missing. stepOf is the one the order is on:
  // an order stays there until you press Next, so filling in details never moves it.
  const needStep = o => !pairs(o) ? 'colour' : !isSized(o) ? 'size' : 'place';
  const STEP_STAGE = { colour: 'waitlist', size: 'sizing', place: 'sized' };
  const stepOf = o => Object.keys(STEP_STAGE).find(k => STEP_STAGE[k] === o.stage) || needStep(o);

  // One TikTok name per line.
  const readHandles = text => [...new Set(text.split(/[\n,]+/).map(l => l.trim()).filter(l => l && !/\s/.test(l)).map(cleanHandle).filter(h => /^[\w.]{2,30}$/.test(h) && !/^(trousers?|2027|reply)$/i.test(h)))]; // a copied comment also brings its word along

  function sums(o, S) {
    const n = pairs(o), r = route(o, S);
    const price = o.price != null && o.price !== '' ? +o.price : S.price;
    const fee = o.fee != null && o.fee !== '' ? +o.fee : r ? r.fee : null;
    const goods = price == null ? null : price * n;
    const total = goods == null || fee == null ? null : goods + fee;
    const dueNow = total == null ? null : S.payPlan === 'deposit' ? Math.round(total * S.depositPct / 100) : total;
    return { n, price, fee, goods, total, dueNow, balance: total == null ? null : total - dueNow };
  }
  // The size chart test. Buyers get chart A or B in turn: whichever has gone out to fewer comes next, A first.
  const ENOUGH = 20;
  const nextChart = orders => { const n = k => orders.filter(o => !o.practice && (o.chartSent || o.sizeChart) === k).length; return n('B') < n('A') ? 'B' : 'A'; };
  // An order counts under the first chart it was sent. Orders with no chart recorded count in neither.
  function chartTest(orders) {
    const out = { A: { got: 0, size: 0, paid: 0 }, B: { got: 0, size: 0, paid: 0 } };
    for (const o of orders) {
      const c = out[o.chartSent]; if (!c || o.practice) continue;
      const paid = paidTotal(o), due = o.inv ? o.inv.dueNow == null ? o.inv.total : o.inv.dueNow : 0; c.got++;
      if (o.letter || ['usual', 'stringWaist', 'waist'].some(k => num(o[k]))) c.size++;
      if (o.inv && paid > 0 && (paid >= due || !['waitlist', 'sizing', 'sized', 'unpaid'].includes(o.stage))) c.paid++;
    }
    const a = out.A, b = out.B; out.enough = a.got >= ENOUGH && b.got >= ENOUGH;
    if (out.enough) { // is the gap in how many paid bigger than luck alone usually makes? (about 95% sure)
      const x = a.paid / a.got, y = b.paid / b.got, all = (a.paid + b.paid) / (a.got + b.got), wide = Math.sqrt(all * (1 - all) * (1 / a.got + 1 / b.got));
      out.ahead = x === y ? '' : x > y ? 'A' : 'B'; out.sure = wide > 0 && Math.abs(x - y) / wide >= 1.96;
    }
    return out;
  }
  const paidTotal = o => (o.payments || []).reduce((a, p) => a + (+p.amount || 0), 0);
  // Sales worked out from the saved orders. An order is a sale from the payment that covers what its invoice asks for first.
  // Refunded orders are left out. Money goes to the trousers first, then to delivery, so part payments split cleanly.
  function stats(orders, from) {
    const out = { orders: 0, pairs: 0, goods: 0, fees: 0, extra: 0, refunds: 0, refunded: 0, kept: 0, unpaid: 0, waiting: 0, balance: 0 }, by = { colours: {}, sizes: {}, states: {} }, add = (m, k, n) => { m[k || 'Not given'] = (m[k || 'Not given'] || 0) + n; }, inside = at => !from || new Date(at) >= new Date(from);
    for (const o of orders) {
      const v = o.inv; if (o.practice || !v || !v.total) continue;
      const paid = paidTotal(o), due = v.dueNow == null ? v.total : v.dueNow, items = v.items || [], pays = (o.payments || []).filter(p => +p.amount).slice().sort((a, b) => new Date(a.at) - new Date(b.at));
      if (o.stage === 'unpaid') { out.unpaid++; out.waiting += Math.max(0, due - paid); continue; }
      if (o.stage === 'refund' || (o.stage === 'closed' && o.refund)) { if (inside(o.stageAt)) { out.refunds++; out.refunded += +o.refund || 0; out.kept += Math.max(0, paid - (+o.refund || 0)); } continue; }
      // Past "Invoice sent" an order is sold, even if a later change to it left something to collect.
      if (['waitlist', 'sizing', 'sized'].includes(o.stage) || !paid || (o.stage === 'closed' && paid < due)) continue;
      const goods = v.total - (+v.fee || 0); let sum = 0, sold = null;
      for (const p of pays) {
        const a = sum; sum += +p.amount; if (!sold && sum >= Math.min(due, paid)) sold = p.at;
        if (!inside(p.at)) continue;
        const part = (lo, hi) => Math.max(0, Math.min(sum, hi) - Math.max(a, lo));
        out.goods += part(0, goods); out.fees += part(goods, v.total); out.extra += part(v.total, Infinity);
      }
      if (o.stage !== 'closed') out.balance += Math.max(0, v.total - paid);
      if (!inside(sold)) continue;
      const n = items.reduce((x, i) => x + (+i.qty || 0), 0); out.orders++; out.pairs += n;
      items.forEach(i => add(by.colours, i.colour, +i.qty || 0)); add(by.sizes, v.letter || (sizeBy(o) === 'chart' ? o.letter : 'Custom'), n); add(by.states, o.state, n);
    }
    out.money = out.goods + out.fees + out.extra;
    for (const k in by) out[k] = Object.entries(by[k]).filter(r => r[1]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    return out;
  }
  // What still has to be filled in before an invoice can be made.
  function invoiceNeeds(o, S) {
    const s = sums(o, S), out = [];
    if (!o.name) out.push("the buyer's name");
    if (!isSized(o)) out.push('their ' + missingSize(o).join(', '));
    if (s.price == null) out.push('your price (Setup)');
    if (!o.state) out.push("the buyer's state");
    if (!o.city) out.push("the buyer's city");
    if (!(S.account.number && S.account.bank) && !S.payLink) out.push('your bank account number (Setup)');
    if (!S.makeDays) out.push('days to make a pair (Setup)');
    return out;
  }
  function makeInvoice(o, S, no, now) {
    const s = sums(o, S), r = route(o, S), z = sizing(o, S.chart) || {};
    return { no, at: now, items: (o.items || []).filter(i => i.qty > 0).map(i => ({ colour: i.colour, qty: i.qty })), price: s.price, fee: s.fee, zone: place(o), how: howText(o, r), courier: r ? r.courier : '', total: s.total, dueNow: s.dueNow, balance: s.balance,
      product: S.product || '', account: S.account, payLink: S.payLink || '', makeDays: S.makeDays, payBy: new Date(new Date(now).getTime() + S.payHours * 36e5).toISOString(),
      size: z.size || null, letter: z.by === 'chart' ? z.letter : z.by === 'body' ? 'Custom' : '', waist: z.waist ? z.waist / 2 : null, hip: z.hip ? z.hip / 2 : null, thigh: z.thigh ? z.thigh / 2 : 0, length: z.length || null, fit: o.fit || 'Relaxed', name: o.name, phone: o.phone || '', terms: S.terms, state: o.state || '', own: blankFee(o.fee) };
  }
  // The invoice again after a detail changed. It keeps its number, dates, price and account, so a later change in Setup never slips into it.
  // The delivery fee moves only when the state or the order's own fee does. Gives null while something is still missing.
  function reinvoice(o, S, was) {
    const v = o.inv, base = 'state' in v ? v : { state: String(v.zone || '').split(', ').pop(), own: blankFee(was.fee) };
    const same = base.state === (o.state || '') && base.own === blankFee(o.fee), x = same ? Object.assign({}, o, { fee: v.fee }) : o;
    const T = Object.assign({}, S, { price: v.price, account: v.account || S.account, payLink: v.payLink || '', makeDays: v.makeDays || S.makeDays, product: v.product, terms: v.terms, payPlan: v.balance ? 'deposit' : 'full', depositPct: v.balance ? v.dueNow / v.total * 100 : 100 });
    if (!pairs(o) || invoiceNeeds(x, T).length) return null;
    const inv = Object.assign(makeInvoice(x, T, v.no, v.at), { payBy: v.payBy, own: blankFee(o.fee) }), diff = ks => ks.some(k => plain(inv[k]) !== plain(v[k]));
    return { inv, made: diff(['items', 'waist', 'hip', 'thigh', 'length', 'fit']), changed: diff(v.letter == null ? [] : ['letter']) || diff(['items', 'fee', 'zone', 'how', 'total', 'waist', 'hip', 'thigh', 'length', 'fit', 'name']) };
  }
  const blankFee = f => f == null || f === '' ? null : +f;
  const plain = v => JSON.stringify(v == null ? null : v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().map(y => [y, x[y]]) : x);
  const invoiceChanged = (o, S) => { if (!o.inv) return false; const a = makeInvoice(o, S, o.inv.no, o.inv.at), k = ['items', 'price', 'fee', 'zone', 'how', 'total', 'dueNow', 'waist', 'hip', 'thigh', 'length', 'fit', 'name', 'account', 'payLink'];
    const sort = v => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().map(x => [x, v[x]]) : v;
    return k.some(x => JSON.stringify(Array.isArray(a[x]) ? a[x].map(sort) : sort(a[x])) !== JSON.stringify(Array.isArray(o.inv[x]) ? o.inv[x].map(sort) : sort(o.inv[x]))); };
  const nextInvoiceNo = (orders, S) => 1 + Math.max(+S.lastInvoice || 0, 0, ...orders.filter(o => !o.practice && o.inv).map(o => +(String(o.inv.no).match(/(\d+)$/) || [0, 0])[1]));
  const invoiceCode = (n, S) => (S.brand || 'IN').replace(/[^a-z]/gi, '').slice(0, 2).toUpperCase() + '-' + String(n).padStart(4, '0');

  const day = d => d ? new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
  const longDay = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString(); };
  const hoursSince = (d, now) => d ? (new Date(now || Date.now()) - new Date(d)) / 36e5 : 0;

  const listing = a => a.slice(0, -1).join(', ') + (a.length > 1 ? ' and ' : '') + a.slice(-1);
  // How a buyer measures a pair that fits, and a form they can copy, fill in and send back.
  const howTo = S => `Lay the pair flat, zipped and buttoned, and measure in inches:

1. Waist: straight across the top
2. Hip: across the widest part
3. Thigh: across one leg, just below the crotch
4. Inside leg: from the crotch down to the hem

Copy this, fill it in and send it back:

Fit (relaxed or closer):
Waist:
Hip:
Thigh:
Inside leg:`;
  const colourList = S => S.colours.map((c, i) => (i + 1) + '. ' + c).join('\n');
  // Chart A: each letter with the numbers people already wear. The example is always one the chart really has.
  const numberRows = S => letterChart(S.chart).map(r => { const n = []; for (let i = Math.ceil(r.from); i <= r.to; i++) n.push(i); return { letter: r.letter, numbers: n }; });
  const sizeLike = S => { const rows = numberRows(S), r = rows.find(x => x.letter === 'M') || rows[0]; return r ? r.letter + ', ' + r.numbers[Math.min(2, r.numbers.length - 1)] + ", 5'10" : "M, 34, 5'10"; };
  const sizeList = S => letterChart(S.chart).map(r => r.letter + ': waist ' + r.from + ' to ' + r.to + ', hips ' + r.hipFrom + ' to ' + r.hipTo).join('\n');
  // The smallest and biggest delivery fee from where you send, for before the buyer's state is known.
  const feeRange = S => { const from = ROUTES[S.sendFrom] ? S.sendFrom : 'Abuja', f = ROUTES[from].map(z => { const own = ((S.fees || {})[from] || {})[z.zone]; return own != null && own !== '' ? +own : z.fee; }), a = Math.min(...f), b = Math.max(...f); return a === b ? money(a) : money(a) + ' to ' + money(b) + ', depending on your state'; };
  const T = {
    comment: { name: 'Reply under the comment', text: "You're on it. Send me \"trouser\" in a message and I'll show you how to pre-order a pair in your size." },
    colour: { name: 'Step 1: ask for the colour', text: "Hi {first}, it's {brand}. Thanks for commenting \"trouser\".\n\nWe make one trouser, the gurkha: a wide waistband that wraps across the front and closes with side buckles, so you don't need a belt. Each pair is a pre-order, made in your size after you pay. There's nothing to pay yet.\n\nThere are 3 quick steps: colour, size, then where to send it.\n\nStep 1 of 3. Which colour do you want?\n\n{colours}\n\nReply with the number.{reach}" },
    sizea: { name: 'Step 2: ask for the size, chart A', text: "Step 2 of 3. What number is on the trousers you wear now?\n\n{numbers}\n\nFind your number. The letter beside it is your size.\n\nReply with your size, number and height, like this:\n{sizelike}\n\nNot sure? Reply CUSTOM and I'll work it out with you." },
    size: { name: 'Step 2: ask for the size, chart B', text: "Step 2 of 3. What's your size?\n\n{sizes}\n\nThe waist is the number on trousers that fit you now. For hips, measure around the widest part.\n\nReply with your letter, your waist number and your height, like this:\nL, 36, 5'10\n\nNot sure, or between two sizes? Reply CUSTOM and I'll work out your size with you." },
    shots: { name: 'Custom size: ask for photos', text: "Step 2 of 3, custom size.\n\nI need two photos and two string measurements. Please only do this if you're 18 or older.\n\nGet ready:\n1. Wear a fitted T-shirt with fitted shorts or trousers. Take off your shoes and belt, and empty your pockets.\n2. Tape a plain A4 sheet upright on the wall at waist height. If you have no A4, use a ₦1,000 note standing on its short side, and tell me.\n3. Stand next to the sheet without covering it, with your heels close to the wall.\n4. Put the phone about 3 metres away (4 big steps) and at waist height, held straight. Use the normal 1x camera, not wide or zoom.\n\nPhoto 1: face the phone, with your arms a little away from your body.\nPhoto 2: turn sideways, with your arms crossed on your chest.\nGet your whole body in, head to feet. You can cover your face.\n\nThe string: wrap it around your waist at your belly button, mark where it meets, then lay it along a ruler. Do the same around the widest part of your hips. Photos alone can be a few inches out, so I use both.\n\nSend the photos with this filled in, in inches:\n\nHeight:\nString waist:\nString hips:\nUsual size:\n\nI only use the photos to work out your size, and I delete them once I have it.\n\nIf you have trousers that fit you perfectly, reply PAIR. Measuring those is even better." },
    pair: { name: 'Custom size: measure a pair that fits', text: "Step 2 of 3, custom size.\n\nTake a pair that already fits you, not stretchy jeans.\n\n{how}" },
    waistask: { name: 'Ask for the waist number', text: "Thanks {first}. What's the waist number on trousers that fit you now, like 34 or 36? This waistband has no belt loops, so I want to get your waist right." },
    askagain: { name: 'Ask once more', text: "Hi {first}, I can still take your {brand} pre-order. I only need {stepneeds}. Should I send that step again?\n\nIf you'd rather not, tell me and I'll stop messaging." },
    onlist: { name: 'Confirm the size', text: "Thank you {first}, I have your size.\n\nColour: {items}\nSize: {size}\n\nI'll message you here when pre-orders open, with the price and the ready date. Please save this number so the message reaches you. Tell me any time if you'd rather I stop." },
    place: { name: 'Step 3: offer and location', text: "Step 3 of 3. Where should I send your pair?\n\nYours: {items} {product}\nSize: {size}\nPrice: {price} a pair\nDelivery: {feerange}\nPayment: {payplan}\nReady: {days} days after you pay\n\nThree things to know before you pay:\n\n1. This is a pre-order. I have your pair made after you pay, and I send you a photo of it before it goes out.\n2. The outfit pictures on my page are AI. They show the style, not your exact pair.\n3. If your pair isn't ready by the date on your receipt, you can have all your money back.\n\nIf you're happy with that, fill this in and send it back. I'll send your invoice next.\n\nName:\nPhone:\nState:\nCity:\nAddress and a landmark:" },
    invoice: { name: 'Send the invoice', text: "Here's your pre-order invoice, {first}.\n\nInvoice {invoice}\n{lines}\nDelivery to {zone}: {delivery}\n{door}\nTotal: {total}\n{duelines}\nYour size: {size}\nFinished trousers: waist {waist}, hip {hip}, thigh {thigh}, inside leg {length} (inches, all the way round except the leg)\nReady: {days} days after you pay, or you can have all your money back\n\n{pay}\nPlease write {invoice} as the reference, so I can find your payment.\n\nPlease check the size and colour first. I'll hold your place until {payby} and confirm here once the money arrives." },
    remind: { name: 'Payment reminder', text: "Hi {first}, I'm holding your {items} pre-order until {payby}. Invoice {invoice} is {due}. Do you still want the pair? If you've paid already, tell me the time and the name on the account, and I'll look for it." },
    release: { name: 'Pre-order cancelled', text: "Hi {first}, I haven't seen a payment for invoice {invoice}, so I've cancelled that pre-order. Your size is saved. Tell me if you still want a pair and I'll send a new invoice. Please don't pay the old invoice." },
    paid: { name: 'Payment received', text: "Payment received, thank you {first}. {amount} for invoice {invoice}. Your pre-order is confirmed.\n\nYour pair will be ready by {ready}. I'll send you a photo before it goes out. If it isn't ready by then, you can have all your money back." },
    tailor: { name: 'Size sheet for the tailor', text: "ORDER {invoice}\nReady by: {tailorby}\n\n{lines2}\n{product}\nSize: {tailorsize}\n\nFinished measurements, in inches:\nWaist {waist} round\nHip {hip} round\nThigh {thigh} round\nHem {hem} round\nInside leg {length}\n{fitline}\n{notes}\n\n{tailornotes}\n\nPlease reply OK, or tell me if a number looks wrong." },
    making: { name: 'With the tailor', text: "Hi {first}, your pair is with the tailor now.\n\nOrder {invoice}, ready by {ready}. I'll send you a photo when it's finished." },
    status: { name: 'Where is my order?', text: "Hi {first}, here's where your order is.\n\nOrder {invoice}: {items}\nNow: {nowat}\nNext: {nextup}\n{readyline}" },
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
    ['Step 1 and 2: colour and size', [['comment', 'Under their \"trouser\" comment'], ['colour', 'When they message you'], ['sizea', 'When they have picked a colour, if it is chart A\u2019s turn'], ['size', 'When they have picked a colour, if it is chart B\u2019s turn'], ['shots', 'When they reply CUSTOM'], ['pair', 'When they reply PAIR'], ['waistask', 'When they give a letter but no waist number'], ['askagain', 'After two days with no reply. Send it once'], ['onlist', 'When you have the size, if pre-orders are not open yet']]],
    ['Step 3: location and invoice', [['place', 'When you have the size. It has the price and the terms, so send it before any payment'], ['invoice', 'When they send their location'], ['remind', 'After a day with no payment'], ['release', 'When the time on the invoice has run out']]],
    ['Order progress', [['paid', 'When the money shows in your bank app'], ['making', 'When the tailor has it'], ['status', 'Any time they ask where their order is'], ['late', 'As soon as you know the date will slip'], ['balance', 'Only if you took part of the payment first'], ['ready', 'When you have checked the pair'], ['sent', 'When the courier has it'], ['fitcheck', 'The day it arrives'], ['photo', 'A day later, if they like it']]],
    ['To the tailor', [['tailor', 'Once the pair is paid for']]],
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
  const productName = p => String(p || 'trousers').replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
  // What the buyer is told when they ask, for each stage: where the order is, then what happens next.
  const WHERE = {
    unpaid: ['your invoice is waiting for payment', 'I give it to the tailor once the money arrives'], paid: ['paid, and next in line for the tailor', 'the tailor makes your pair'], making: ['with the tailor', 'I check it against your size and send you a photo'], checked: ['finished and checked', 'it goes out for delivery'],
    sent: ['on the way to you', 'tell me when you have it'], done: ['delivered', 'tell me how it fits'], fixing: ['being adjusted', 'I check it again and send it back to you'], refund: ['refund agreed', 'I send your money back'],
  };
  // Fills one template. Anything not known yet comes back in `missing`.
  function fill(key, o, S) {
    const s = sums(o, S), z = sizing(o, S.chart), inv = o.inv, rt = route(o, S), missing = [];
    const t = (S.tpl && S.tpl[key]) || T[key].text;
    const lines = inv ? inv.items : (o.items || []);
    const price = inv ? inv.price : s.price;
    const paySource = inv ? { account: inv.account, payLink: inv.payLink } : S;
    const balance = inv ? inv.total - paidTotal(o) : null;
    const v = {
      first: first(o) || 'there', brand: S.brand, items: itemText(o), size: !z ? '' : z.by === 'chart' ? z.letter + (num(o.usual) ? ' (waist ' + num(o.usual) + ')' : '') : 'custom, from ' + (z.by === 'body' ? (num(o.photoWaist) ? 'your photos and string' : 'your string measurements') : 'the pair you measured'), price: money(price),
      how: howTo(S), colours: colourList(S), sizes: sizeList(S), numbers: numberRows(S).map(x => x.letter + ': ' + x.numbers.join(', ')).join('\n'), sizelike: sizeLike(S), product: productName(inv ? inv.product : S.product), feerange: feeRange(S), stepneeds: { colour: 'your colour', size: 'your size', place: 'your delivery details' }[stepOf(o)], payplan: payPlan(S), reach: !o.phone && S.whatsapp ? "\n\nIf it's easier, message me on WhatsApp: " + S.whatsapp + '.' : '',
      days: inv ? inv.makeDays : S.makeDays, invoice: inv ? inv.no : o.released || '', zone: inv ? inv.zone : place(o), door: inv ? inv.how : howText(o, rt), deliveryline: rt && o.city ? 'Delivery to ' + place(o) + ': ' + money(s.fee) + '\n' + howText(o, rt) + '\n' : '',
      placeask: rt && o.city ? "If yes, I'll send your invoice." : 'If yes, tell me your state and city so I can add delivery.',
      addressask: rt && rt.how === 'centre' ? "You'll collect it from the " + rt.courier + ' centre' + (o.centre ? ' at ' + o.centre : ' nearest to ' + (o.city || 'you')) + '. Please send a phone number you will answer' + (o.phone ? ', or tell me if this one is right: ' + o.phone : '') + '.' : o.address ? 'Please check the delivery address, and that the rider can call this number:\n' + [o.address, place(o), o.phone].filter(Boolean).join('\n') : 'Please send your full address in ' + (place(o) || 'your city') + ', a landmark, and a phone number you will answer.',
      waybill: o.tracking ? (/fez/i.test(o.courier || '') ? 'Order ID: ' : 'Waybill number: ') + o.tracking + '\n' : '',
      arrive: rt && rt.how === 'centre' ? 'Collect it from the ' + rt.courier + ' centre' + (o.centre ? ' at ' + o.centre : ' nearest to you') + ' with this number. Please go within 3 working days, because they charge a daily fee after that.' : 'Please keep your phone on for the rider.',
      lines: lines.filter(i => i.qty > 0).map(i => i.qty + ' x ' + i.colour + ' ' + productName(inv ? inv.product : S.product) + ': ' + money(price * i.qty)).join('\n'),
      lines2: lines.filter(i => i.qty > 0).map(i => i.qty + ' x ' + i.colour).join('\n'),
      delivery: inv ? (inv.fee ? money(inv.fee) : 'free') : money(s.fee), total: inv ? money(inv.total) : money(s.total),
      due: inv ? money(Math.max(0, inv.dueNow - paidTotal(o))) : '', balance: balance === null ? '' : money(balance),
      duelines: inv && inv.balance ? 'Pay now: ' + money(inv.dueNow) + '\nBefore delivery: ' + money(inv.balance) + '\n' : '',
      waist: z ? inch(z.waist) : '', hip: z ? inch(z.hip) : '', thigh: z ? inch(z.thigh) : '', length: z ? inch(z.length) : '', fit: o.fit || 'Relaxed', fitline: z && z.by === 'pair' ? 'Fit: ' + (o.fit || 'Relaxed') : '',
      tailorsize: z ? [z.letter && z.by === 'chart' ? z.letter : 'Custom', z.size ? 'nearest waist size ' + z.size : ''].filter(Boolean).join(', ') : '', tailornotes: S.tailorNotes, thighcut: z ? inch(z.thigh) : '', hem: z && z.row ? inch(z.row.hem) : 'as agreed',
      notes: z && z.notes.length ? z.notes.join('\n') : '', tailorby: o.readyBy ? day(addDays(o.readyBy, -tailorGap(o))) : '',
      pay: payText(paySource), payby: inv ? day(inv.payBy) + ', ' + new Date(inv.payBy).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '',
      amount: money(paidTotal(o)), ready: day(o.readyBy), 
      courier: o.courier, refund: money(o.refund), nowat: (WHERE[o.stage] || [])[0] || '', nextup: (WHERE[o.stage] || [])[1] || '',
      readyline: ['paid', 'making'].includes(o.stage) && o.readyBy ? 'Ready by: ' + day(o.readyBy) : o.stage === 'sent' && o.tracking ? (/fez/i.test(o.courier || '') ? 'Order ID: ' : 'Waybill number: ') + o.tracking + (o.courier ? ' with ' + o.courier : '') : '',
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

  const payPlan = S => S.payPlan === 'deposit' ? S.depositPct + '% when you order, and the rest before delivery' : 'in full when you order';
  // One message with the buyer's details left as [gaps], for reading or copying without an order.
  function blank(key, S) {
    const v = { first: '[name]', brand: S.brand, how: howTo(S), colours: colourList(S), sizes: sizeList(S), numbers: numberRows(S).map(x => x.letter + ': ' + x.numbers.join(', ')).join('\n'), sizelike: sizeLike(S), product: productName(S.product), feerange: feeRange(S), stepneeds: '[your colour, your size or your delivery details]', payplan: payPlan(S), reach: '', items: '[colour]', size: '[size]', nowat: '[where it is]', nextup: '[what happens next]', readyline: '', fitline: '', tailorsize: '[size]', tailornotes: S.tailorNotes, price: money(S.price) || '[your price]', days: S.makeDays || '[days to make a pair]', invoice: '[invoice number]',
      deliveryline: 'Delivery to [city]: [fee]\n', placeask: 'If yes, tell me your state and city so I can add delivery.', lines: '[number] x [colour] ' + productName(S.product) + ': [amount]', lines2: '[number] x [colour]', zone: '[city]', delivery: '[fee]', door: '[to your door, or the centre to collect from]', total: '[total]',
      duelines: S.payPlan === 'deposit' ? 'Pay now: [amount]\nBefore delivery: [amount]\n' : '', waist: '[waist]', hip: '[hip]', thigh: '[thigh]', thighcut: '[thigh]', length: '[inside leg]', hem: '[hem]', fit: '[fit]', notes: '', tailorby: '[date]', pay: payText(S) || '[your bank account]', payby: '[day and time]', due: '[amount]', amount: '[amount]', ready: '[date]', balance: '[amount]',
      addressask: 'Please send your full address, a landmark, and a phone number you will answer.', courier: '[courier]', waybill: 'Waybill number: [number]\n', arrive: 'Please keep your phone on for the rider.', refund: '[amount]' };
    return ((S.tpl && S.tpl[key]) || T[key].text).replace(/\{(\w+)\}/g, (m, k) => k in v ? String(v[k]) : m).replace(/\n{3,}/g, '\n\n').trim();
  }
  const doorTowns = state => !DOOR[state] || DOOR[state] === '*' ? [] : DOOR[state].split('|').filter(t => !['ph', 'portharcourt', 'ado', 'oshogbo'].includes(t)).map(t => t.replace(/\b\w/g, c => c.toUpperCase()));

  // What needs doing on one order. level 2 = act now, 1 = your next step, 0 = waiting.
  function todo(o, S, now) {
    now = now || Date.now(); const sent = o.sent || {}, h = k => hoursSince(sent[k], now), at = hoursSince(o.stageAt, now);
    const waitOn = (hours, what) => sent.askagain ? [0, 'Asked twice. Leave it now'] : hours > 48 ? [1, 'No reply yet. Ask once more'] : [0, 'Waiting for ' + what];
    switch (o.stage) {
      case 'waitlist': {
        const asked = sent.colour || sent.ask; // 'ask' is what this message was called before the three steps
        if (pairs(o)) return [1, 'Colour is in. Go to the size'];
        if (!asked) return [1, 'Ask for the colour'];
        return waitOn(hoursSince(asked, now), 'the colour');
      }
      case 'sizing': {
        const bad = measureProblems(o, S.chart)[0], custom = o.custom || sizeBy(o) === 'body', last = Math.max(...['sizea', 'size', 'shots', 'pair', 'waistask'].map(k => +new Date(sent[k] || 0)));
        if (isSized(o)) return bad ? [1, 'Check the size'] : [1, 'Size is in. Go to the location'];
        if (custom && !sent.shots && !sent.pair) return [1, 'Send the custom size steps'];
        if (!last && !sent.ask) return [1, 'Ask for the size'];
        if (bad && sizeBy(o)) return [1, 'Check the size'];
        return waitOn(hoursSince(last || sent.ask, now), 'the size');
      }
      case 'sized':
        if (!S.selling) return sent.onlist ? [0, 'Waiting for pre-orders to open'] : [1, 'Confirm the size'];
        if (o.released) return sent.release ? [0, 'Pre-order cancelled. The size is saved'] : [1, 'Tell them the pre-order is cancelled'];
        if (measureProblems(o, S.chart).length) return [1, 'Check the size'];
        if (!(sent.place || sent.open)) return [1, 'Send the offer and ask for the location'];
        if (missingSize(o).length) return [1, 'Add the ' + missingSize(o).join(', ')];
        if (!o.name || !o.state || !o.city) return waitOn(hoursSince(sent.place || sent.open, now), 'their location');
        return [1, invoiceNeeds(o, S).length ? 'Finish your Setup to make the invoice' : 'Make the invoice'];
      case 'unpaid': {
        const over = new Date(now) > new Date(o.inv.payBy);
        if (invoiceChanged(o, S)) return [2, 'Details changed. Update the invoice'];
        if (paidTotal(o) >= o.inv.dueNow) return [1, 'The payment is recorded. Press Next'];
        if (over) return [2, 'Not paid in time. Cancel the pre-order'];
        if (!sent.invoice) return [1, 'Send the invoice'];
        if (!sent.remind && h('invoice') > 24) return [2, 'Not paid yet. Send a reminder'];
        return [0, 'Waiting for payment until ' + day(o.inv.payBy)];
      }
      case 'paid': return sent.paid && sent.tailor ? [1, 'Get the tailor’s OK, then press Next'] : sent.paid ? [1, 'Send the sheet to the tailor'] : [1, 'Confirm the payment'];
      case 'making': {
        const left = (new Date(o.readyBy) - new Date(now)) / 864e5;
        if (left < 0) return [2, 'Late. Agree a new date'];
        if (left < tailorGap(o) + 1) return [2, 'Collect from the tailor. Due ' + day(o.readyBy)];
        return sent.making ? [0, 'With the tailor. Due ' + day(o.readyBy)] : [1, 'Tell the buyer it is with the tailor'];
      }
      case 'checked': return o.inv && o.inv.total - paidTotal(o) > 0 ? [1, 'Ask for the balance of ' + money(o.inv.total - paidTotal(o))] : [1, 'Book the delivery'];
      case 'sent': return at > 72 ? [2, 'Sent 3 days ago. Did it arrive?'] : sent.sent ? [0, 'On the way'] : [1, 'Send the tracking'];
      case 'done': return !sent.fitcheck ? [1, 'Ask how they fit'] : !sent.photo && h('fitcheck') > 24 ? [1, 'Ask for a photo'] : [0, 'Finished'];
      case 'fixing': return !sent[o.fault === 'ours' ? 'fixours' : 'fixbuyer'] ? [1, 'Answer about the fit'] : at > 24 * 7 ? [2, 'Being fixed for over a week'] : [0, 'Being fixed'];
      case 'refund': return [2, 'Refund ' + (money(o.refund) || '') + ' is due'];
      default: return [0, 'Closed'];
    }
  }
  const api = { STATES, ROUTES, GIG, FEZ, place, route, howText, STAGES, SIDE, ALL, stageName, CHART, DEFAULTS, PRACTICE, withDefaults, settingsFor, num, inch, money, phoneIntl, cleanHandle, first, label, pairs, itemText, sizing, sizeBy, BY, LETTERS, letterChart, heightIn, legFromHeight, fromPhotos, SHEETS, stepOf, needStep, productName, feeRange, colourList, sizeList, numberRows, sizeLike, EASE, WHERE, measureProblems, isSized, missingSize, readHandles, sums, stats, nextChart, chartTest, ENOUGH, paidTotal, invoiceNeeds, makeInvoice, reinvoice, invoiceChanged, nextInvoiceNo, invoiceCode, day, longDay, addDays, hoursSince, T, FIXED_KEYS, FLOW, blank, doorTowns, fill, todo, howTo, payText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Core = api;
})(typeof window !== 'undefined' ? window : globalThis);
