{
const C = window.Core, $ = s => document.querySelector(s);
// Builds elements; text always goes in as text, never as markup.
const h = (tag, props, ...kids) => {
  const e = document.createElement(tag);
  for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  kids.flat(3).forEach(k => k != null && k !== false && e.append(k.nodeType ? k : document.createTextNode(k)));
  return e;
};
// Icons are drawn here, one line each. The words on a button pick its icon, so the same action always looks the same.
// They sit beside the words and are hidden from screen readers, which read the words.
const ICONS = {
  back: 'M19 12H5M11 6l-6 6 6 6', next: 'M5 12h14M13 6l6 6-6 6', copy: 'M9 9h11v11H9zM6 15H4V4h11v2', chat: 'M4 5h16v11H11l-5 4v-4H4z', save: 'M12 4v11M7 11l5 5 5-5M5 20h14', share: 'M12 15V4M8 8l4-4 4 4M5 12v8h14v-8',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', plus: 'M12 5v14M5 12h14', check: 'M5 13l4 4L19 7', edit: 'M4 20l1-5L16 4l4 4L9 19zM13 7l4 4', photo: 'M3 7h5l2-2h4l2 2h5v12H3zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6', x: 'M6 6l12 12M18 6L6 18',
  open: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', money: 'M3 6h18v12H3zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2', play: 'M8 5l11 7-11 7z', undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10H9', out: 'M13 4h6v16h-6M9 8l-4 4 4 4M5 12h9',
  orders: 'M5 4h14v16H5zM9 9h6M9 13h6M9 17h3', sales: 'M5 20v-8M12 20V4M19 20v-5', messages: 'M4 5h16v11H11l-5 4v-4H4z', sizes: 'M2 8h20v8H2zM6 8v3M10 8v4M14 8v3M18 8v4', delivery: 'M2 6h12v10H2zM14 10h4l4 3v3h-8M6 19a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3M18 19a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3', setup: 'M3 7h9M18 7h3M3 17h3M12 17h9M15 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M9 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
};
const icon = k => { const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), p = document.createElementNS(N, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICONS[k]); s.append(p); return s; };
const PICK = [[/^(Back|All orders)/, 'back'], [/^Next/, 'next'], [/^Copy/, 'copy'], [/WhatsApp$/, 'chat'], [/^Save/, 'save'], [/^Share/, 'share'], [/^Delete/, 'trash'], [/^(Add|Start another)/, 'plus'], [/^(Done|Keep|The money is in|They know|I deleted|Set the date|Agree|Change it)/, 'check'], [/^(Cancel|Close|Keep it as it was)/, 'x'],
  [/^Open/, 'open'], [/^Record/, 'money'], [/^We're late/, 'clock'], [/photo/, 'photo'], [/^(Update|Change|Fill in)/, 'edit'], [/^Start a practice/, 'play'], [/^Put the first/, 'undo'], [/^Sign out/, 'out'], [/^Remove/, 'trash']];
const lab = t => { if (typeof t !== 'string') return t; const k = (PICK.find(x => x[0].test(t)) || [])[1]; return !k ? [t] : k === 'next' ? [t, icon(k)] : [icon(k), t]; };
const btn = (text, onclick, cls, more) => h('button', Object.assign({ type: 'button', className: cls || '', onclick }, more), /inl/.test(cls || '') ? text : lab(text));
const now = () => new Date().toISOString();
const fmtInput = d => { const x = new Date(d); return new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const fromInput = v => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d, 12).toISOString(); };

let db = null, downloads = null, raw = {}, haveSettings = false, haveOrders = false, canSave = false;
let orders = [], openId = null, filter = 'all', query = '', fieldSig = '', drafts = {};
const S = () => C.withDefaults(raw), SF = o => C.settingsFor(raw, o), get = id => orders.find(o => o.id === id);

let toastT; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3200); };
const notice = t => { $('#notice').textContent = t || ''; $('#notice').hidden = !t; };

/* ---------- saving: one write at a time for each document ---------- */
const chains = {};
function write(path, how, data) {
  const run = async () => {
    const ref = db.doc(path), go = () => how === 'delete' ? ref.delete() : ref[how](data);
    try { await go(); } catch (e) {
      if (e && e.code === 'unavailable') { await new Promise(r => setTimeout(r, 600 + Math.random() * 600)); await go(); } else throw e;
    }
  };
  const p = (chains[path] || Promise.resolve()).then(run).then(() => notice(''), e => { console.error(e); notice("That change didn't save. Check your connection and try it again."); });
  return chains[path] = p;
}
const merge = (a, b) => { const o = Object.assign({}, a); for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? merge(o[k], b[k]) : b[k]; return o; };
function save(id, patch, note, opt) {
  const i = orders.findIndex(o => o.id === id); if (i < 0) return;
  if (!canSave) { toast('Still connecting. Try again in a moment.'); return; }
  if (note) patch.history = (orders[i].history || []).concat({ at: now(), text: note }).slice(-60);
  if (patch.stage) { patch.stageAt = now(); if (id === openId && patch.stage !== orders[i].stage) { moved = true; peek = null; } }
  Object.assign(orders[i], merge(orders[i], patch)); // same object, so buttons already on screen see the change
  write('orders/' + id, 'update', patch); render(opt);
}
// A field saves as it loses focus, which can be in the middle of a tap on a button. Redrawing then would lose the tap,
// so redraws wait until the tap has landed.
let tapAt = 0, tapping = false, waiting = null, waitOpt = null;
addEventListener('pointerdown', () => { tapping = true; }, true);
addEventListener('pointerup', () => { tapping = false; tapAt = Date.now(); if (waiting) { clearTimeout(waiting); waiting = setTimeout(flush, 400); } }, true);
addEventListener('pointercancel', () => { tapping = false; }, true);
addEventListener('click', () => { tapAt = 0; tapping = false; if (waiting) { clearTimeout(waiting); waiting = setTimeout(flush, 0); } }, true);
function flush() { waiting = null; const o = waitOpt; waitOpt = null; draw(o || {}); }
function render(opt) {
  waitOpt = waitOpt ? { keepFields: waitOpt.keepFields && (opt || {}).keepFields, all: waitOpt.all || (opt || {}).all } : opt || {};
  // Even with no tap, wait a moment: a field saves before the next field has the focus.
  if (!waiting) waiting = setTimeout(flush, tapping ? 1500 : Date.now() - tapAt <= 400 ? 400 : 0);
}
// A change to an order's details. When it already has an invoice, the invoice follows. If they've paid and the total would move, it asks first.
const ON_INVOICE = ['items', 'sizeBy', 'letter', 'usual', 'height', 'waist', 'hip', 'thigh', 'length', 'fit', 'stringWaist', 'stringHip', 'photoWaist', 'photoHip', 'photoLeg', 'name', 'phone', 'state', 'city', 'fee', 'door'];
function edit(id, patch, note, opt) {
  const o = get(id), r = o.inv && ON_INVOICE.some(k => k in patch) && C.reinvoice(merge(o, patch), SF(o), o);
  if (!r) { save(id, patch, note, opt); return; }
  const was = o.inv.total, total = r.inv.total, paid = C.paidTotal(o), again = opt2 => {
    const sent = {}, p = Object.assign({}, patch, { inv: r.inv });
    if (r.changed) { r.inv.changed = { at: now(), from: was }; if (o.stage === 'unpaid') sent.invoice = sent.remind = null; toast((paid ? 'Receipt ' : 'Invoice ') + o.inv.no + ' updated' + (total !== was ? ': ' + C.money(total) : '')); }
    if (r.made && (o.sent || {}).tailor && ['unpaid', 'paid', 'making'].includes(o.stage)) { sent.tailor = null; if (o.stage === 'making') p.resheet = true; }
    p.sent = sent; save(id, p, r.changed ? (note ? note + '. ' : '') + 'Invoice ' + o.inv.no + ' updated' + (total !== was ? ' from ' + C.money(was) + ' to ' + C.money(total) : '') : note, opt2);
  };
  if (!paid || total === was) { again(opt); return; }
  let ok = false;
  ask('This changes the total', [h('p', {}, C.label(o) + ' has paid ' + C.money(paid) + '. The total goes from ' + C.money(was) + ' to ' + C.money(total) + '.'), h('p', {}, total > paid ? 'You\u2019d still have ' + C.money(total - paid) + ' to collect before it goes out.' : total < paid ? 'They\u2019d have paid ' + C.money(paid - total) + ' too much.' : 'That matches what they paid.'), h('p', { className: 'small' }, 'The payment you recorded stays as it is.')],
    btn('Change it', () => { ok = true; closeDlg(); fieldSig = ''; again({ all: true }); }, 'main'));
  dlg.addEventListener('close', () => { if (!ok) { fieldSig = ''; render({ all: true }); } }, { once: true });
}
// Looking back at an earlier step of an order that has an invoice. The order itself stays where it is.
let peek = null;
const viewOf = o => peek && o.inv ? Object.assign({}, o, { stage: peek }) : o;
const INPUTS = { waitlist: 'the colour', sizing: 'the size', sized: 'the location' };
const backFrom = o => { const i = C.STAGES.findIndex(s => s.k === o.stage); return i > 0 ? C.STAGES[i - 1].k : o.stage === 'fixing' ? o.before || 'done' : o.stage === 'refund' ? o.before || 'paid' : o.stage === 'closed' && o.refund ? 'refund' : null; };
const backLabel = k => 'Back to ' + (INPUTS[k] || 'step ' + (C.STAGES.findIndex(s => s.k === k) + 1 || '') + ': ' + C.stageName(k)).replace('step : ', '');
function goTo(id, k) {
  const o = get(id); moved = true;
  if (o.inv && (INPUTS[k] || k === o.stage)) { peek = k === o.stage ? null : k; render({ all: true }); return; }
  peek = null; fieldSig = ''; save(id, Object.assign({ stage: k }, o.stage === 'refund' && { refund: null }), 'Back to: ' + C.stageName(k));
}
function create(o) {
  const id = 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t = now();
  const doc = Object.assign({ stage: 'waitlist', created: t, stageAt: t, items: [], sent: {}, payments: [], fit: 'Relaxed', history: [{ at: t, text: 'Added' }] }, o);
  orders.push(Object.assign({ id }, doc)); write('orders/' + id, 'set', doc); return id;
}
async function saveSettings(patch) { raw = merge(raw, patch); await write('settings/main', 'set', raw); }

/* ---------- navigation ---------- */
let lastTab = ''; document.querySelectorAll('.tabs a').forEach(a => a.prepend(icon(a.dataset.tab))); $('#add').prepend(icon('plus'));
const TABS = ['orders', 'sales', 'messages', 'sizes', 'delivery', 'guide', 'setup'];
const go = id => { location.hash = id; };
function route() {
  const x = location.hash.slice(1); const tab = TABS.includes(x) ? x : 'orders';
  openId = x.startsWith('o-') ? x.slice(2) : null; peek = null;
  for (const t of TABS) $('#view-' + t).hidden = t !== tab;
  document.querySelectorAll('.tabs a').forEach(a => a.dataset.tab === (tab === 'guide' ? 'messages' : tab) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.body.classList.toggle('open', !!openId);
  if (tab === 'guide' && !$('#view-guide').children.length) $('#view-guide').append($('#guide-html').content.cloneNode(true));
  if (tab === 'setup') renderSetup(); if (tools[tab]) tools[tab]();
  fieldSig = ''; render(); if ((openId && innerWidth < 900) || tab !== lastTab) scrollTo(0, 0); lastTab = tab;
}
addEventListener('hashchange', route);

/* ---------- list ---------- */
const live = () => orders.filter(o => !o.practice);
function renderList() {
  const st = $('#stages'), count = k => orders.filter(o => k === 'all' ? o.stage !== 'closed' : k === 'todo' ? C.todo(o, SF(o))[0] > 0 : o.stage === k).length;
  const show = [['all', 'All'], ['todo', 'To do']].concat(C.ALL.filter(s => count(s.k)).map(s => [s.k, s.name]));
  if (!show.some(s => s[0] === filter)) filter = 'all';
  st.replaceChildren(...show.map(([k, n]) => btn([n + ' ', h('span', { className: 'n' }, count(k))].map(x => x), () => { filter = k; renderList(); }, '', { 'aria-pressed': String(filter === k) })));
  const inq = live().filter(o => ['waitlist', 'sizing', 'sized'].includes(o.stage)), col = {}, siz = {};
  inq.forEach(o => { (o.items || []).forEach(i => col[i.colour] = (col[i.colour] || 0) + i.qty); const z = C.sizing(o, S().chart); if (z && z.size) siz[z.size] = (siz[z.size] || 0) + 1; });
  const tally = (m, by) => Object.entries(m).sort(by).map(([k, n]) => k + ' × ' + n).join(', ');
  const to = {}; inq.forEach(o => { if (o.state) to[o.state] = (to[o.state] || 0) + 1; });
  const d = $('#demand'); d.hidden = !Object.keys(col).length;
  d.replaceChildren(h('b', {}, 'Wanted so far: '), tally(col, (a, b) => b[1] - a[1]), Object.keys(siz).length ? '. Sizes: ' + tally(siz, (a, b) => a[0] - b[0]) : '', Object.keys(to).length ? '. Going to: ' + tally(to, (a, b) => b[1] - a[1]) : '');
  const ql = query.trim().toLowerCase(), qd = ql.replace(/\D/g, '');
  const rows = orders.filter(o => (filter === 'all' ? o.stage !== 'closed' || ql : filter === 'todo' ? C.todo(o, SF(o))[0] > 0 : o.stage === filter)
    && (!ql || [o.name, o.handle, o.city, o.state, o.inv && o.inv.no].some(v => String(v || '').toLowerCase().includes(ql)) || (qd.length > 2 && C.phoneIntl(o.phone).includes(qd.replace(/^0/, '')))))
    .map(o => ({ o, t: C.todo(o, SF(o)) })).sort((a, b) => b.t[0] - a.t[0] || new Date(a.o.stageAt) - new Date(b.o.stageAt));
  $('#list').replaceChildren(...rows.slice(0, 200).map(({ o, t }) => h('button', { type: 'button', className: 'row l' + t[0], 'aria-current': String(o.id === openId), onclick: () => go('o-' + o.id) },
    h('span', { className: 'a' }, h('b', {}, C.label(o), o.practice ? ' ' : '', o.practice && h('span', { className: 'tag' }, 'Practice')), h('span', { className: 'st' }, C.stageName(o.stage))),
    h('span', { className: 'do' }, t[1]))));
  if (rows.length > 200) $('#list').append(h('p', { className: 'small' }, 'Showing the first 200. Search to find the rest.'));
  if (!rows.length) $('#list').append(!haveOrders ? h('p', { className: 'empty' }, 'Opening your orders…') : orders.length ? h('p', { className: 'empty' }, ql || filter !== 'all' ? 'Nothing matches that.' : 'Nothing open right now. Finished orders are under Closed.') :
    h('div', { className: 'empty' }, h('p', {}, 'No buyers yet. Add the first TikTok names, or try the whole flow with a made-up order.'), btn('Start a practice order', practice, 'main')));
}
function practice() {
  const old = orders.find(o => o.practice); if (old) { orders = orders.filter(o => o !== old); write('orders/' + old.id, 'delete'); }
  go('o-' + create({ practice: true, handle: 'practice.buyer', history: [{ at: now(), text: 'Practice order started. Every detail is made up.' }] }));
}
const SAMPLE = {
  colour: { items: [{ colour: 'Black', qty: 1 }] }, chart: { sizeBy: 'chart', letter: 'L', usual: 36, height: "5'10" },
  body: { sizeBy: 'body', height: "5'10", usual: 34, stringWaist: 36.5, stringHip: 41 }, pair: { sizeBy: 'pair', waist: 17.5, hip: 21.5, thigh: 13.75, length: 31, usual: 34 },
  place: { name: 'Tobi Sample', phone: '0800 000 0000', state: 'Lagos', city: 'Yaba', address: '1 Sample Street, near the market' },
};

/* ---------- messages ---------- */
async function copy(text, ok) { try { await navigator.clipboard.writeText(text); toast(ok || 'Copied'); return true; } catch { toast('Copying was blocked. Press and hold the text instead.'); return false; } }
const markSent = (o, key) => { delete drafts[o.id + key]; save(o.id, Object.assign({ sent: { [key]: now() } }, key === 'sizea' ? chartWent(o, 'A') : key === 'size' ? chartWent(o, 'B') : null, key === 'tailor' && o.resheet && { resheet: false }), 'Opened or copied: ' + C.T[key].name); };
function msgBlock(o, key, closed) {
  const s = SF(o), f = C.fill(key, o, s), dk = o.id + key, to = key === 'tailor' ? s.tailorPhone : o.phone, wa = C.phoneIntl(to);
  if (drafts[dk] && drafts[dk].base !== f.text) delete drafts[dk];
  const val = drafts[dk] ? drafts[dk].text : f.text, link = t => 'https://wa.me/' + wa + '?text=' + encodeURIComponent(t);
  const a = wa && key !== 'comment' && h('a', { className: 'btn main', href: link(val), target: '_blank', rel: 'noopener', onclick: () => setTimeout(() => markSent(o, key), 400) }, lab('Open in WhatsApp'));
  const ta = h('textarea', { value: val, rows: Math.min(9, val.split('\n').reduce((n, l) => n + 1 + Math.floor(l.length / 44), 1)), 'aria-label': C.T[key].name, oninput: () => { drafts[dk] = { base: f.text, text: ta.value }; if (a) a.href = link(ta.value); } });
  const stop = f.missing.length && !drafts[dk];
  const body = [ta, f.missing.length ? h('p', { className: 'warn' }, 'Still missing: ' + [...new Set(f.missing)].join(', ') + '.') : null,
    h('div', { className: 'acts' }, !stop && a, btn('Copy', async () => { if (await copy(ta.value)) markSent(o, key); }, !a ? 'main' : '', { disabled: !!stop }),
      !a && key !== 'comment' && o.handle && !o.practice && key !== 'tailor' && h('a', { className: 'btn', href: 'https://www.tiktok.com/@' + encodeURIComponent(o.handle), target: '_blank', rel: 'noopener' }, lab('Open on TikTok')))];
  const when = (o.sent || {})[key];
  const nophone = !wa && key !== 'comment' && (key === 'tailor' ? h('p', { className: 'small', style: 'margin-top:8px' }, 'Add your tailor\u2019s WhatsApp number in ', h('a', { href: '#setup' }, 'Setup'), ' and this opens in their chat, already filled in.')
    : h('p', { className: 'small', style: 'margin-top:8px' }, 'No WhatsApp number yet. ', btn('Add their number', () => showField('phone'), 'link inl'), ' to open their chat from here.'));
  if (nophone) body.push(nophone);
  return closed ? h('details', { className: 'msg', id: 'msg-' + key }, h('summary', {}, h('span', {}, typeof closed === 'string' ? closed : C.T[key].name + (when ? ', sent ' + C.day(when) : ''))), body) : h('div', {}, body);
}

/* ---------- dialogs ---------- */
const dlg = $('#dlg'), closeDlg = () => dlg.close();
function ask(title, body, ...acts) { dlg.replaceChildren(h('h2', {}, title), ...body, h('div', { className: 'acts' }, ...acts, btn('Cancel', closeDlg))); dlg.showModal(); }
const field = (label, el) => h('label', {}, label, el);

$('#add').addEventListener('click', () => {
  const inp = (id, p) => h('input', Object.assign({ id }, p)), tt = inp('add-handle', { placeholder: '@first.buyer' }), nm = inp('add-name'), ph = inp('add-phone', { type: 'tel' });
  const many = h('textarea', { id: 'addtext', rows: 5, placeholder: '@first.buyer\n@second.buyer' });
  ask('Add a buyer', [h('p', {}, 'Fill in what you have. One of these is enough to start.'),
    h('div', { className: 'grid' }, h('div', { className: 'full' }, field('TikTok name', tt)), h('div', { className: 'full' }, field('Name', nm)), h('div', { className: 'full' }, field('WhatsApp number', ph))),
    h('details', { style: 'margin-top:14px' }, h('summary', {}, 'Add several TikTok names at once'), field('One name on each line', many))], btn('Add', () => {
    const list = many.value.trim(), handle = C.cleanHandle(tt.value), name = nm.value.trim(), phone = ph.value.trim(), num = C.phoneIntl(phone);
    if (phone && !num) { toast('Check the WhatsApp number.'); ph.focus(); return; }
    if (!handle && !name && !phone && !list) { toast('Add a TikTok name, a name or a number.'); tt.focus(); return; }
    const names = C.readHandles(list), has = n => orders.some(o => (o.handle || '').toLowerCase() === n.toLowerCase());
    if (list && !names.length) { toast("I couldn't find a TikTok name in that list. Put one on each line."); return; }
    let id = null, hit = null;
    if (handle || name || phone) {
      hit = live().find(o => !['done', 'closed'].includes(o.stage) && ((handle && (o.handle || '').toLowerCase() === handle.toLowerCase()) || (num && C.phoneIntl(o.phone) === num)));
      const d = {}; for (const [k, v] of [['handle', handle], ['name', name], ['phone', phone]]) if (v && !(hit && hit[k])) d[k] = v;
      if (hit) { id = hit.id; fieldSig = ''; if (Object.keys(d).length) save(id, d); } else id = create(d);
    }
    const fresh = names.filter(n => !has(n)); fresh.forEach(n => create({ handle: n })); closeDlg();
    if (id) { toast(hit ? 'Already here: ' + C.label(get(id)) : 'Added'); go('o-' + id); if (openId === id) render(); return; }
    render(); toast(fresh.length + ' added' + (names.length > fresh.length ? ', ' + (names.length - fresh.length) + ' already there' : ''));
  }, 'main'));
});
function makeInvoice(o) {
  const s = SF(o), n = C.nextInvoiceNo(orders, S()), no = o.practice ? 'PRACTICE-1' : C.invoiceCode(n, s); if (!o.practice) saveSettings({ lastInvoice: n });
  fieldSig = ''; save(o.id, { stage: 'unpaid', released: null, inv: C.makeInvoice(o, s, no, now()), payments: [], sent: { invoice: null, remind: null } }, 'Invoice ' + no + ' made');
}
function payDialog(o, n) {
  const old = n == null ? null : o.payments[n], due = o.inv.total - C.paidTotal(o), first = old ? old.amount : C.paidTotal(o) ? due : o.inv.dueNow;
  const amt = h('input', { id: 'pay-amt', inputMode: 'numeric', value: first }), dt = h('input', { id: 'pay-date', type: 'date', value: fmtInput(old ? old.at : new Date()) }), how = h('select', { id: 'pay-how' }, ['Bank transfer', 'Payment link', 'Cash'].map(x => h('option', { selected: !!old && old.how === x }, x)));
  const read = () => { const a = C.num(amt.value); if (!a || !dt.value) { toast('Add the amount and the date.'); return null; } return { amount: a, at: fromInput(dt.value), how: how.value }; };
  const over = total => { if (total > o.inv.total) toast('That is ' + C.money(total - o.inv.total) + ' more than the invoice.'); }, fields = h('div', { className: 'grid' }, field('Amount in naira', amt), field('Date', dt), h('div', { className: 'full' }, field('How', how)));
  if (old) {
    const put = (pays, note, x) => { closeDlg(); save(o.id, Object.assign({ payments: pays }, x), note); over(pays.reduce((s, p) => s + p.amount, 0)); };
    ask('Change this payment', [fields], btn('Keep the changes', () => { const p = read(); if (!p) return; // the ready date follows the payment date, unless you've already agreed another one
      const move = o.readyBy && C.day(o.readyBy) === C.day(C.addDays(old.at, o.inv.makeDays)); put(o.payments.map((y, i) => i === n ? p : y), 'Payment changed from ' + C.money(old.amount) + ' to ' + C.money(p.amount), move && { readyBy: C.addDays(p.at, o.inv.makeDays) }); }, 'main'),
      btn('Remove this payment', () => put(o.payments.filter((y, i) => i !== n), 'Payment of ' + C.money(old.amount) + ' removed')));
    return;
  }
  ask('Record the payment', [h('p', {}, 'Open your bank app and look for ' + C.money(first) + ' with the reference ' + o.inv.no + '. Go by the app, never by a screenshot.'), fields],
    btn('The money is in', () => {
      const pay = read(); if (!pay) return;
      const pays = (o.payments || []).concat(pay), total = pays.reduce((s, p) => s + p.amount, 0), p = { payments: pays };
      if (o.stage === 'unpaid' && total >= o.inv.dueNow) { p.stage = 'paid'; p.readyBy = C.addDays(pay.at, o.inv.makeDays); }
      closeDlg(); fieldSig = ''; save(o.id, p, C.money(pay.amount) + ' received by ' + how.value.toLowerCase()); if (o.stage === 'unpaid' && total < o.inv.dueNow) toast(C.money(o.inv.dueNow - total) + ' still to come before you start.'); over(total);
    }, 'main'));
}
// The payments recorded so far, each one open to correct.
const payList = o => h('ul', { className: 'pays' }, (o.payments || []).map((p, i) => h('li', {}, h('span', {}, h('b', {}, C.money(p.amount)), ', ' + C.day(p.at) + ', ' + String(p.how || '').toLowerCase()), btn('Change', () => payDialog(o, i), 'link', { 'aria-label': 'Change the payment of ' + C.money(p.amount) }))));
function lateDialog(o) {
  const dt = h('input', { id: 'late-date', type: 'date', value: fmtInput(o.readyBy || new Date()) });
  ask("We're late", [h('p', {}, 'Agree the new date with the tailor first.'), field('New ready date', dt)], btn('Set the date', () => { if (!dt.value) return; closeDlg(); save(o.id, { readyBy: fromInput(dt.value), lateMsg: true, sent: { late: null } }, 'New ready date: ' + C.day(fromInput(dt.value))); }, 'main'));
}
function refundDialog(o) {
  const paid = C.paidTotal(o), cut = !['paid'].includes(o.stage), a = h('input', { id: 'ref-amt', inputMode: 'numeric', value: paid });
  ask('Refund', [h('p', {}, 'They paid ' + C.money(paid) + '. ' + (cut ? 'If the pair is late, faulty or wrong, refund all of it. If they changed their mind after cutting, you can keep what the fabric and sewing cost.' : "Cutting hasn't started, so refund all of it.")), field('Refund in naira', a)],
    btn('Agree the refund', () => { const n = C.num(a.value); if (!n || n > paid) { toast('The refund has to be between ₦1 and ' + C.money(paid) + '.'); return; } closeDlg(); save(o.id, { refund: n, before: o.stage, stage: 'refund', sent: { refund: null, refunded: null } }, 'Refund of ' + C.money(n) + ' agreed'); }, 'main'));
}
function removeDialog(o) {
  const m = C.fill('removed', o, SF(o)).text, paid = o.practice ? 0 : C.paidTotal(o);
  ask('Delete ' + C.label(o) + '?', [h('p', {}, 'This deletes the order for good, with the name, number, address and measurements.'),
    paid > 0 && h('p', { className: 'warn' }, 'They paid ' + C.money(paid) + '. Deleting this also deletes your record of the payment' + (['refund', 'closed'].includes(o.stage) ? '.' : ', and it doesn\u2019t refund them.')), !o.practice && h('p', { className: 'small' }, 'If they asked you to delete their details, copy this first: "' + m + '"')].filter(Boolean),
    btn('Delete for good', () => { closeDlg(); orders = orders.filter(x => x !== o); write('orders/' + o.id, 'delete'); go('orders'); toast('Deleted'); }, 'main'), !o.practice && btn('Copy the message', () => copy(m)));
}
function release(o) { save(o.id, { stage: 'sized', inv: null, released: o.inv.no, sent: { invoice: null, remind: null, release: null } }, 'Pre-order cancelled. Invoice ' + o.inv.no + ' is no longer valid'); }
const pdfName = (o, what) => (what === 'tailor' ? 'Size sheet' : docWord(o)) + ' ' + o.inv.no + '.pdf';
async function makePdf(o, what) {
  for (const f of ['fonts.js', 'jspdf.umd.min.js', 'invoice.js'].map(x => '/trouser-files/' + x)) if (!document.querySelector(`script[src="${f}"]`)) await new Promise((ok, no) => { const s = h('script', { src: f, onload: ok, onerror: () => { s.remove(); no(new Error(f)); } }); document.body.append(s); });
  return (what === 'tailor' ? window.drawTailor : window.drawInvoice)(o, SF(o)).output('blob');
}
async function savePdf(o, what) {
  try { await downloads.save({ filename: pdfName(o, what), data: await makePdf(o, what) }); toast('Saved. Attach it in the chat.'); }
  catch (e) { console.error(e); if (e && e.code === 'declined') return; toast("The PDF didn't save. Try again."); }
}
// Phones, and some computers, can hand the PDF straight to WhatsApp.
// The two size charts as pictures. Both always show the numbers in Setup.
// Chart A: find the number on the trousers you wear and read off the letter.
async function chartA() {
  const s = S(), rows = C.numberRows(s), W = 1080, H = 560 + rows.length * 158, c = h('canvas', { width: W, height: H }), g = c.getContext('2d');
  await document.fonts.load('400 90px Anton').catch(() => {});
  const red = '#740b19', cream = '#f0e8d5', ink = '#241412', t = (x, X, Y, px, col) => { g.font = '400 ' + px + 'px Anton,"Arial Narrow",sans-serif'; g.fillStyle = col; g.textAlign = 'center'; g.fillText(x, X, Y); };
  const box = (x, y, w, k, col) => { const e = 24; g.fillStyle = col; g.beginPath(); g.moveTo(x + e, y); g.arcTo(x + w, y, x + w, y + k, e); g.arcTo(x + w, y + k, x, y + k, e); g.arcTo(x, y + k, x, y, e); g.arcTo(x, y, x + w, y, e); g.fill(); };
  g.fillStyle = cream; g.fillRect(0, 0, W, H); g.fillStyle = red; g.fillRect(0, 0, W, 301); t('What number is on', 540, 127, 82, cream); t('the trousers you wear now?', 540, 231, 82, cream);
  const cols = Math.max(4, ...rows.map(r => r.numbers.length)), step = 720 / cols, px = Math.min(81, step * .62); // more than four numbers to a letter: closer together and smaller
  rows.forEach((r, i) => { const y = 330 + i * 158; box(40, y, 1001, 145, '#fbf7ec'); box(40, y, 241, 145, red); t(r.letter, 160, y + 110, 91, cream); r.numbers.forEach((n, k) => t(n, 300 + step * (k + .5), y + 72 + px * .42, px, ink)); });
  const y = 330 + rows.length * 158; t('Reply with your size, number and height', 540, y + 73, 50, red); t('Like this: ' + C.sizeLike(s), 540, y + 139, 44, ink); t("Not sure? Reply CUSTOM and we'll work it out with you", 540, y + 197, 32, '#6d5750');
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('no picture')), 'image/png'));
}
// Chart B: waist and hips for each letter.
async function chartB() {
  const s = S(), rows = C.letterChart(s.chart), W = 1080, H = 640 + rows.length * 124, c = h('canvas', { width: W, height: H }), g = c.getContext('2d');
  await Promise.all(['400 90px Anton', '400 34px "Libre Franklin"', '700 48px "Libre Franklin"'].map(f => document.fonts.load(f).catch(() => {})));
  const t = (x, X, Y, f, col, al) => { g.font = f; g.fillStyle = col; g.textAlign = al || 'left'; g.fillText(x, X, Y); }, red = '#740b19', cream = '#f0e8d5', ink = '#241412', L = '"Libre Franklin",sans-serif', A = 'Anton,"Arial Narrow",sans-serif';
  g.fillStyle = cream; g.fillRect(0, 0, W, H); g.fillStyle = red; g.fillRect(0, 0, W, 250);
  t(s.brand.toUpperCase(), 72, 100, '400 52px ' + A, cream); t('Size chart', 72, 200, '400 88px ' + A, cream); t('Inches', W - 72, 200, '700 40px ' + L, cream, 'right');
  t('Size', 72, 330, '700 34px ' + L, '#6d5750'); t('Waist', 470, 330, '700 34px ' + L, '#6d5750', 'center'); t('Hips', 840, 330, '700 34px ' + L, '#6d5750', 'center');
  rows.forEach((r, i) => { const y = 356 + i * 124; g.fillStyle = i % 2 ? cream : '#fbf7ec'; g.fillRect(48, y, W - 96, 124); t(r.letter, 72, y + 90, '400 76px ' + A, red); t(r.from + ' to ' + r.to, 470, y + 80, '700 50px ' + L, ink, 'center'); t(r.hipFrom + ' to ' + r.hipTo, 840, y + 80, '700 50px ' + L, ink, 'center'); });
  const y = 356 + rows.length * 124; ['Waist: the number on trousers that fit you now.', 'Hips: measure around the widest part.', 'Between two sizes? Reply CUSTOM.'].forEach((x, i) => t(x, 72, y + 82 + i * 56, '400 36px ' + L, ink));
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('no picture')), 'image/png'));
}
const CHARTS = { A: { draw: chartA, file: ' size chart.png', msg: 'sizea', about: 'the number they wear' }, B: { draw: chartB, file: ' size chart, waist and hips.png', msg: 'size', about: 'waist and hips' } };
const chartFor = o => o.sizeChart || o.chartSent || C.nextChart(orders.filter(x => x !== o));
// The first chart sent is the one being tested, so it's written once and never changed. Someone ordering again already knows their size and isn't part of the test.
const chartWent = (o, k) => o.chartSent || o.repeat ? {} : { chartSent: k, chartAt: now(), sizeChart: k };
const chartButtons = (k, o) => h('div', { className: 'acts' },
  canShare && btn('Share chart ' + k, async () => { try { await navigator.share({ files: [new File([await CHARTS[k].draw()], S().brand + CHARTS[k].file, { type: 'image/png' })] }); const p = o && chartWent(o, k); if (p && p.chartSent) save(o.id, p, 'Shared size chart ' + k); } catch (e) { if (e && e.name !== 'AbortError') toast('Sharing didn\u2019t work here. Save the picture instead.'); } }),
  btn('Save chart ' + k + ' as a picture', async () => { try { await downloads.save({ filename: S().brand + CHARTS[k].file, data: await CHARTS[k].draw() }); toast('Saved. Attach it in the chat.'); } catch (e) { console.error(e); if (!e || e.code !== 'declined') toast("The picture didn't save. Try again."); } }));
// Which chart this buyer gets. It takes turns by itself; picking the other one is always possible.
function chartPick(o) {
  const at = chartFor(o), opt = k => h('label', { className: 'pick' }, h('input', { type: 'radio', name: 'chart-' + o.id, id: 'f-chart-' + k, checked: at === k, onchange: () => save(o.id, { sizeChart: k }, null, { all: true }) }), 'Chart ' + k + ': ' + CHARTS[k].about);
  return h('div', { style: 'margin-bottom:12px' }, h('fieldset', { className: 'picks', style: 'margin-bottom:6px' }, h('legend', {}, 'Size chart'), opt('A'), opt('B')),
    h('p', { className: 'small', style: 'margin:0' }, o.repeat ? 'They\u2019ve ordered before, so they aren\u2019t part of the chart test.' : o.chartSent ? 'Chart ' + o.chartSent + ' went to them first, so the test counts them under ' + o.chartSent + '.' : o.practice ? 'Practice orders aren\u2019t counted in the chart test.' : 'New buyers get A and B in turn, so you can see which one sells more.'));
}
const canShare = (() => { try { return !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }); } catch { return false; } })();
async function sharePdf(o, what) {
  try { const f = new File([await makePdf(o, what)], pdfName(o, what), { type: 'application/pdf' }); await navigator.share({ files: [f] }); }
  catch (e) { if (e && e.name === 'AbortError') return; console.error(e); toast("Sharing didn't work here. Save the PDF instead."); }
}
const pdfButtons = (o, what) => h('div', { className: 'acts' }, canShare && btn(what === 'tailor' ? 'Share the sheet' : 'Share the PDF', () => sharePdf(o, what)), btn(what === 'tailor' ? 'Save the sheet as PDF' : 'Save as PDF', () => savePdf(o, what)));

/* ---------- one order ---------- */
const stateSelect = (o, id, onchange) => h('select', { id, onchange }, h('option', { value: '' }, 'Choose'), C.STATES.map(x => h('option', { value: x, selected: o.state === x }, x)));
// Says what delivery costs and whether the courier comes to the door.
function doorBox(o, s) {
  const r = C.route(o, s); if (!r) return null;
  const fee = C.sums(o, s).fee, pick = h('select', { id: 'ndoor', onchange: () => { fieldSig = ''; edit(o.id, { door: pick.value }); } }, [['', 'Go by the list'], ['door', 'To the door'], ['centre', 'They collect from a centre']].map(([v, n]) => h('option', { value: v, selected: (o.door || '') === v }, n)));
  return h('div', { style: 'margin-top:12px' }, h('p', { style: 'margin:0' }, h('b', {}, fee ? C.money(fee) : 'Free'), ' with ' + r.courier + (r.how === 'door' ? ', to the door.' : r.how ? ', collected from a centre.' : '. Add the city to see if it goes to the door.')),
    r.how === 'centre' && !r.checked ? h('p', { className: 'warn' }, o.city + " isn't on the list of places where " + r.courier + ' delivers to the door. Ask them, then tell the buyer before they pay.') : null,
    r.how && r.courier === C.GIG ? h('details', { open: !!o.door }, h('summary', {}, 'GIG told you something different?'), pick) : null);
}
const docWord = o => C.paidTotal(o) ? 'Receipt' : 'Invoice';
// The nine steps. The ones behind you are buttons that take you back; the names are in the line under them and on each button.
const bar = o => {
  const i = C.STAGES.findIndex(s => s.k === o.stage), at = viewOf(o).stage; if (i < 0) return null;
  return h('ol', { className: 'bar', 'aria-label': 'Steps of this order' }, C.STAGES.map((s, n) => { const here = s.k === at, cls = (n <= i ? 'on' : '') + (here ? ' here' : '');
    return h('li', { 'aria-hidden': n > i ? 'true' : null }, n > i || here ? h('span', { className: cls, 'aria-current': here ? 'step' : null, title: s.name }, n + 1) : h('button', { type: 'button', className: cls, id: 'step-' + n, title: s.name, 'aria-label': 'Step ' + (n + 1) + ', ' + s.name, onclick: () => goTo(o.id, s.k) }, n + 1)); }));
};
// The same progress in words, for everyone. The numbers above it are the same steps.
const progress = o => {
  const i = C.STAGES.findIndex(s => s.k === o.stage), next = i < 0 ? { fixing: C.stageName('checked'), refund: C.stageName('closed') }[o.stage] : (C.STAGES[i + 1] || {}).name;
  return h('p', { className: 'progress' }, 'Order progress: ' + (i < 0 ? '' : (i + 1) + ' of ' + C.STAGES.length + ', '), h('b', {}, C.stageName(o.stage)), (next ? '. Next: ' + next : '') + '.' + (o.readyBy && ['paid', 'making', 'checked'].includes(o.stage) ? ' Due ' + C.day(o.readyBy) + '.' : '') + (i > 0 ? ' Tap an earlier number to go back.' : ''));
};
function invoiceCard(o) {
  const v = o.inv, paid = C.paidTotal(o), left = Math.max(0, v.total - paid), dl = (a, b, c) => [h('dt', { className: c || '' }, a), h('dd', { className: c || '' }, b)];
  return h('div', {}, h('div', { className: 'inv' }, h('header', {}, h('span', { className: 'num' }, SF(o).brand), h('span', {}, docWord(o) + ' ' + v.no)),
    h('div', { className: 'in' }, h('b', {}, v.name), h('br'), C.longDay(v.at) + (left ? ', pay by ' + C.day(v.payBy) : ''),
      h('dl', {}, v.items.map(i => dl(i.qty + ' × ' + i.colour + ' ' + C.productName(v.product), C.money(v.price * i.qty))), dl(h('span', {}, 'Delivery: ' + v.zone, v.how ? h('small', { style: 'display:block' }, v.how) : null), v.fee ? C.money(v.fee) : 'Free'), dl('Total', C.money(v.total), 'tot'),
        paid ? [dl('Paid', C.money(paid)), left ? dl('Left to pay', C.money(left)) : paid > v.total ? dl('Paid too much', C.money(paid - v.total)) : null] : v.balance ? [dl('Pay now', C.money(v.dueNow)), dl('Before delivery', C.money(v.balance))] : null),
      left && v.account.number ? h('div', {}, h('div', { className: 'acct' }, v.account.number), v.account.bank + (v.account.name ? ', ' + v.account.name : '')) : null, left && v.payLink ? h('div', { style: 'overflow-wrap:anywhere' }, 'Pay here: ' + v.payLink) : null)),
    v.changed && h('p', { className: 'upd' }, docWord(o) + ' updated ' + C.day(v.changed.at) + ' with your changes.' + (v.changed.from !== v.total ? ' The total was ' + C.money(v.changed.from) + '.' : '') + ((o.sent || {}).invoice ? '' : ' Send it to them again.')), o.stage !== 'unpaid' && pdfButtons(o, 'invoice'));
}
// What each stage is for, in a few words, and what its Next button leads to.
const GOAL = { waitlist: 'Get their colour', sizing: 'Get their size', sized: 'Get their location', unpaid: 'Get the payment', paid: 'Give it to the tailor', making: 'Get it made', checked: 'Send it out', sent: 'Get it delivered', done: 'Check they like it', fixing: 'Fix the pair', refund: 'Give the money back', closed: 'Closed' };
let moved = false; // set when the open order changes stage, so the page goes back to the top of the new one
const to = (o, stage, note, more) => () => { fieldSig = ''; save(o.id, Object.assign({ stage }, more), note); };
// Every stage has the same shape: numbered parts from top to bottom, then one Next button. Messages for other moments sit under it.
function renderPeek(o) {
  const s = SF(o), step = C.stepOf({ stage: peek }), real = C.stageName(o.stage), prev = backFrom({ stage: peek }), was = $('#other'), keys = { colour: ['colour'], size: ['sizea', 'size', 'shots', 'pair', 'waistask'], place: ['place'] }[step];
  return h('section', { className: 'next' }, h('h3', {}, { colour: 'Change their colour', size: 'Change their size', place: 'Change their location' }[step]), h('p', { className: 'now' }, 'You\u2019ve gone back. The order itself is still at \u201c' + real + '\u201d.'),
    h('div', { className: 'peek' }, h('div', { id: 'stepfields' })), h('div', { id: 'need' }),
    h('div', { className: 'acts go' }, h('button', { type: 'button', className: 'main', id: 'next-btn', onclick: () => { const n = stepNeeds(viewOf(get(o.id))); if (n.need.length) { toast('Still needed: ' + n.need.join(', ')); showField(n.to); return; } goTo(o.id, get(o.id).stage); } }, lab('Done, back to \u201c' + real + '\u201d')), prev && btn(backLabel(prev), () => goTo(o.id, prev))),
    h('details', { id: 'other', open: !!(was && was.open) }, h('summary', {}, 'Messages for this step'), keys.map(k => msgBlock(o, k, true))));
}
function renderNext(o) {
  if (peek && o.inv) return renderPeek(o);
  const s = SF(o), t = C.todo(o, s), sent = o.sent || {}, z = C.sizing(o, s.chart), parts = [], more = [], go = [];
  const P = (title, ...kids) => parts.push(h('li', {}, h('h4', {}, title), kids));
  const D = k => h('p', { className: 'donemsg' }, '✓ Sent ' + C.day(sent[k]));
  // A message part: open until it's sent, then one line with the message folded under it.
  let lead = false; // part 1 is a message still to send, so the line under the heading would only repeat it
  const M = (title, k, ...kids) => { if (!parts.length) lead = !sent[k]; P(title, sent[k] ? [D(k), msgBlock(o, k, 'See the message, or send it again')] : msgBlock(o, k), kids); };
  const N = (label, f, cls = 'main') => go[cls === 'main' ? 'unshift' : 'push'](btn(label, f, cls, cls === 'main' ? { id: 'next-btn' } : {}));
  if (o.lateMsg && ['paid', 'making'].includes(o.stage)) P('Tell them about the new date', msgBlock(o, 'late'), h('div', { className: 'acts' }, btn('They know about the new date', () => save(o.id, { lateMsg: false }))));
  switch (o.stage) {
    case 'waitlist': case 'sizing': case 'sized': {
      const step = C.stepOf(o), by = C.sizeBy(o) || (o.custom ? 'body' : 'chart'), quiet = k => sent[k] && C.hoursSince(sent[k]) > 48 && !sent.askagain && C.needStep(o) === step;
      let ask = step === 'colour' ? 'colour' : step === 'size' ? { chart: CHARTS[chartFor(o)].msg, body: 'shots', pair: 'pair' }[by] : !s.selling ? 'onlist' : o.released ? 'release' : 'place';
      if (step === 'place' && s.selling && o.released && sent.release) ask = 'place';
      M({ colour: 'Ask for their colour', sizea: 'Ask for their size', size: 'Ask for their size', shots: 'Ask for photos and string measurements', pair: 'Ask them to measure a pair that fits', onlist: 'Tell them you have their size', release: 'Tell them the pre-order is cancelled', place: 'Send the price and ask where it goes' }[ask], ask,
        /^sizea?$/.test(ask) && chartButtons(chartFor(o), o), quiet(ask) && h('div', { style: 'margin-top:12px' }, h('p', {}, 'No reply for two days. Ask once more:'), msgBlock(o, 'askagain')));
      if (/^sizea?$/.test(ask)) parts[parts.length - 1].firstChild.after(chartPick(o));
      P({ colour: 'Fill in their colour', size: 'Fill in their size', place: 'Fill in where it goes' }[step], h('div', { id: 'stepfields' }), o.practice && h('div', { className: 'acts' }, btn('Fill in sample details', () => { fieldSig = ''; edit(o.id, Object.assign({}, SAMPLE[step === 'size' ? by : step]), null, { all: true }); })));
      if (step === 'colour') { if (o.handle) more.push(msgBlock(o, 'comment', true)); }
      else {
        
        if (step === 'size') { ['sizea', 'size', 'shots', 'pair'].filter(k => k !== ask && !(/^sizea?$/.test(ask) && /^sizea?$/.test(k))).forEach(k => more.push(msgBlock(o, k, true))); more.push(msgBlock(o, 'waistask', true)); }
        else if (C.sizeBy(o) === 'chart' && !o.usual) more.push(msgBlock(o, 'waistask', true));
      }
      go.unshift(h('button', { type: 'button', className: 'main', id: 'next-btn', onclick: () => goNext(o.id) })); break;
    }
    case 'unpaid': {
      const changed = C.invoiceChanged(o, s), over = Date.now() > new Date(o.inv.payBy);
      if (changed) P('Update the invoice', h('p', {}, 'The order changed after this invoice was made.'), h('div', { className: 'acts' }, btn('Update the invoice', () => { const need = C.invoiceNeeds(o, s); if (need.length) { toast('First add ' + need.join('; ')); return; } save(o.id, { inv: C.makeInvoice(o, s, o.inv.no, now()), sent: { invoice: null, remind: null } }, 'Invoice ' + o.inv.no + ' updated. Send it again'); }, 'main')));
      const inHand = C.paidTotal(o) >= o.inv.dueNow;
      M(o.inv.changed ? 'Send the updated invoice' : 'Send the invoice', 'invoice', h('p', { className: 'small', style: 'margin:14px 0 0' }, 'Then add the PDF to the same chat.'), pdfButtons(o, 'invoice'));
      if (inHand) { P('Check the payment you recorded', payList(o)); N('Next: the payment is in', () => to(o, 'paid', 'Payment confirmed', o.readyBy ? {} : { readyBy: C.addDays(o.payments[o.payments.length - 1].at, o.inv.makeDays) })()); break; }
      if (sent.invoice && !over && C.hoursSince(sent.invoice) > 24) M('Remind them', 'remind'); else if (!over) more.push(msgBlock(o, 'remind', true));
      P('Check your bank app', h('p', {}, over ? 'The time on this invoice has run out. Look for the money one last time. If it isn’t there, cancel the pre-order.' : 'Look for ' + o.inv.no + ' and ' + C.money(Math.max(0, o.inv.dueNow - C.paidTotal(o))) + '. Never go by a screenshot. They have until ' + C.day(o.inv.payBy) + '.'), C.paidTotal(o) ? payList(o) : null);
      N('Cancel the pre-order', () => { if (C.paidTotal(o)) { toast('They have paid part of it. Use the refund button under Something went wrong.'); return; } release(o); }, over ? 'main' : ''); N('Record the payment', () => payDialog(o), over ? '' : 'main'); break;
    }
    case 'paid': M('Tell them the money arrived', 'paid'); M('Send the size sheet to the tailor', 'tailor', h('p', { className: 'small', style: 'margin:14px 0 0' }, 'You can send it as a PDF too.'), pdfButtons(o, 'tailor')); more.push(msgBlock(o, 'status', true)); N('Next: the tailor has it', to(o, 'making', 'Given to the tailor')); break;
    case 'making': if (o.resheet) M('Send the tailor the new sizes', 'tailor', pdfButtons(o, 'tailor')); M('Tell them it’s being made', 'making'); P('Check the pair when you collect it', h('p', {}, 'Lay it flat and measure. All the way round, it should be:'), z ? h('dl', { className: 'nums' }, [['Waist', z.waist], ['Hip', z.hip], ['Thigh', z.thigh], ['Inside leg', z.length]].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, C.inch(v))))) : null, h('p', { className: 'small' }, 'It’s due ' + C.day(o.readyBy) + '.'));
      more.push(msgBlock(o, 'tailor', true), pdfButtons(o, 'tailor'), msgBlock(o, 'status', true)); N('Next: checked and ready', to(o, 'checked', 'Checked against the measurements')); break;
    case 'checked': {
      if (o.inv.total - C.paidTotal(o) > 0) { M('Ask for the balance', 'balance'); P('Check your bank app', h('p', {}, 'Record it once the money shows.')); N('Record the balance', () => payDialog(o)); break; }
      M('Send a photo and check the address', 'ready');
      const c = h('input', { id: 'ncourier', value: o.courier || (o.inv && o.inv.courier) || '', placeholder: C.GIG, onchange: () => save(o.id, { courier: c.value.trim() }) }), tr = h('input', { id: 'ntrack', value: o.tracking || '', onchange: () => save(o.id, { tracking: tr.value.trim() }) }), cen = h('input', { id: 'ncentre', value: o.centre || '', onchange: () => save(o.id, { centre: cen.value.trim() }) });
      P('Book the courier', h('div', { className: 'grid' }, field('Courier', c), field('Waybill number or order ID', tr), C.route(o, s).how === 'centre' ? h('div', { className: 'full' }, field('Which ' + C.GIG + ' centre', cen)) : null));
      more.push(msgBlock(o, 'status', true));
      N('Next: it has gone out', () => { if (!c.value.trim()) { toast('Add the courier first.'); c.focus(); return; } if (/gig|fez/i.test(c.value) && !tr.value.trim()) { toast('Add the waybill number, so you and the buyer can track it.'); tr.focus(); return; } to(o, 'sent', 'Sent with ' + c.value.trim() + (tr.value.trim() ? ', ' + tr.value.trim() : ''), { courier: c.value.trim(), tracking: tr.value.trim() })(); }); break;
    }
    case 'sent': M('Send them the tracking', 'sent'); P('Wait for it to arrive', h('p', {}, 'They tell you, or you check with ' + (o.courier || 'the courier') + '.')); more.push(msgBlock(o, 'status', true)); N('Next: it arrived', to(o, 'done', 'Delivered')); break;
    case 'done': M('Ask how they fit', 'fitcheck'); M('A day later, ask for a photo', 'photo'); N('Start another order for them', () => again(o), ''); break;
    case 'fixing': { const k = o.fault === 'ours' ? 'fixours' : 'fixbuyer'; M('Answer about the fit', k); P('Get the pair fixed', h('p', {}, o.fault === 'ours' ? 'You pay for delivery both ways.' : 'One adjustment is free. They pay for delivery.')); N('Next: fixed and ready', to(o, 'checked', 'Fixed and checked again', { courier: '', tracking: '', sent: { ready: null, sent: null, fitcheck: null, photo: null } })); break; }
    case 'refund': M('Ask where to send the money', 'refund'); P('Send ' + C.money(o.refund) + ' from your bank app'); M('Tell them it’s sent', 'refunded'); N('Next: the refund is sent', to(o, 'closed', 'Refund of ' + C.money(o.refund) + ' sent', { closedWhy: 'Refunded ' + C.money(o.refund) })); break;
    default: parts.push(); more.push(msgBlockIf(o, 'refunded')); N('Start another order for them', () => again(o), '');
  }
  const prev = backFrom(o); if (prev) go.splice(go.findIndex(b => b.id === 'next-btn') + 1, 0, btn(backLabel(prev), () => goTo(o.id, prev)));
  const extra = more.filter(Boolean), was = $('#other');
  return h('section', { className: 'next' }, h('h3', {}, GOAL[o.stage] || 'Closed'), h('p', { className: 'now l' + t[0], hidden: lead && t[0] === 1 }, o.stage === 'closed' ? o.closedWhy || 'This order is closed.' : t[1]),
    parts.length ? h('ol', { className: 'parts' }, parts) : null, h('div', { id: 'need' }), h('div', { className: 'acts go' }, go),
    extra.length ? h('details', { id: 'other', open: !!(was && was.open) }, h('summary', {}, 'Other messages'), extra) : null);
}
// What's still missing on this step, and the words on its Next button. Updated as details are typed.
function stepNeeds(o) {
  const s = SF(o), step = C.stepOf(o), size = C.missingSize(o).filter(x => x !== 'colour'), bad = C.measureProblems(o, s.chart);
  if (step === 'colour') return { need: C.pairs(o) ? [] : ['a colour'], label: 'Next: their size', to: 'col-0' };
  const at = { size: 'size-0', height: 'height', waist: 'waist', hip: 'hip', thigh: 'thigh', 'inside leg': 'length', 'string waist': 'stringWaist', hips: 'stringHip' }[size[0]];
  if (step === 'size') return { need: size, bad: size.length ? [] : bad, label: 'Next: their location', to: at };
  const need = [!C.pairs(o) && 'a colour', ...size, !o.name && 'their name', !o.state && 'their state', !o.city && 'their city'].filter(Boolean), setup = [s.price == null && 'your price', !s.makeDays && 'days to make a pair', !(s.account.number && s.account.bank) && !s.payLink && 'your bank account number'].filter(Boolean);
  if (o.inv) return { need, bad, to: !C.pairs(o) ? 'col-0' : size.length ? at : !o.name ? 'name' : !o.state ? 'state' : 'city' };
  return { need, bad, setup, closed: !s.selling, label: 'Next: make the invoice', unsent: s.selling && !((o.sent || {}).place || (o.sent || {}).open), to: !C.pairs(o) ? 'col-0' : size.length ? at : !o.name ? 'name' : !o.state ? 'state' : 'city' };
}
function renderNeed(o) {
  const box = $('#need'), b = $('#next-btn'); if (!box) return; if (!INPUTS[viewOf(o).stage]) { box.replaceChildren(); return; }
  if (peek && o.inv) {
    const n = stepNeeds(viewOf(o)), v = o.inv, d = v.total - C.paidTotal(o), w = docWord(o) + ' ' + v.no, paid = C.paidTotal(o);
    box.replaceChildren(...[n.need.length ? h('p', { className: 'still' }, 'Still needed: ' + n.need.join(', ') + '. Until then, ' + w + ' keeps the old details.') : h('p', { className: 'ready' }, '\u2713 ' + w + ' matches these details: ' + C.money(v.total) + (paid && d > 0 ? ', with ' + C.money(d) + ' still to collect.' : paid && d < 0 ? '. They\u2019ve paid ' + C.money(-d) + ' too much.' : '.')), n.bad && n.bad.length ? h('p', { className: 'warn' }, n.bad.join(' ')) : null].filter(Boolean)); return;
  }
  const n = stepNeeds(viewOf(o)), list = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0], out = [];
  if (n.need.length) out.push(h('p', { className: 'still' }, 'Still needed: ' + list(n.need) + '.'));
  if (n.bad && n.bad.length) out.push(h('p', { className: 'warn' }, n.bad.join(' ')));
  if (n.closed) out.push(h('p', { className: 'still' }, 'Pre-orders aren\u2019t open, so there\u2019s no invoice yet. Open them in ', h('a', { href: '#setup' }, 'Setup'), '.'));
  else if (n.setup && n.setup.length) out.push(h('p', { className: 'still' }, 'Add ' + list(n.setup) + ' in ', h('a', { href: '#setup' }, 'Setup'), ' first.'));
  if (!out.length) out.push(h('p', { className: 'ready' }, n.unsent ? 'All filled in. Send the message in part 1 before you go on: it has the price and the refund promise.' : '✓ All filled in.'));
  if (box.textContent !== out.map(x => x.textContent).join('')) box.replaceChildren(...out);
  const ready = !n.need.length && !(n.setup && n.setup.length) && !n.closed; b.className = ready ? 'main' : 'main wait';
  const words = n.bad && n.bad.length && ready ? n.label.replace('Next:', 'Next anyway:') : n.label; if (b.textContent !== words) b.replaceChildren(...lab(words));
}
// Next never sits there greyed out: if something is missing, it says what and goes to that field.
function goNext(id) {
  const o = get(id), n = stepNeeds(o);
  if (n.need.length) { toast('Still needed: ' + n.need.join(', ')); showField(n.to); return; }
  if (n.closed) { toast('Open pre-orders in Setup first'); return; } if (n.setup && n.setup.length) { toast('Add ' + n.setup.join(', ') + ' in Setup first'); return; }
  const step = C.stepOf(o); if (step === 'place') { makeInvoice(o); toast('Invoice made. Send it next.'); return; }
  to(o, step === 'colour' ? 'sizing' : 'sized', step === 'colour' ? 'On to the size' : 'On to the location', Object.assign({ sent: { askagain: null } }, step === 'colour' && !o.sizeChart && !o.repeat && { sizeChart: chartFor(o) }))();
}
// Opens All details at one field.
function showField(k) { const e = $('#f-' + k); if (!e) return; const d = e.closest('details'); if (d) d.open = true; e.focus({ focusVisible: true }); e.scrollIntoView({ block: 'center' }); }
// Opens the photo tool in the dialog. With an order it keeps the numbers; without one it only shows them.
function openPhotos(o) {
  const d = $('#dlg'); let box;
  const shut = () => { box.drop(); closeDlg(); };
  box = window.photoSizer({ h, btn, height: o && o.height, done: o && (r => { fieldSig = ''; const p = Object.assign({ sizeBy: 'body', custom: true, photosGone: null }, r); shut(); edit(o.id, p, 'Size worked out from photos: waist ' + C.inch(r.photoWaist) + ', hips ' + C.inch(r.photoHip)); toast('Numbers kept. The photos were not.'); }), close: shut });
  d.replaceChildren(box); d.classList.add('wide'); d.addEventListener('close', () => { box.drop(); d.classList.remove('wide'); d.replaceChildren(); }, { once: true }); d.showModal();
}
const photoBox = o => h('div', { className: 'full' }, h('div', { className: 'acts', style: 'margin:0' }, btn('Work out the size from their photos', () => openPhotos(o))), h('p', { className: 'small', style: 'margin:6px 0 0' }, 'Save both photos to this device first.'));
// A new order for someone who has ordered before keeps their details and size, and starts at the colour.
function again(o) {
  const keep = {}; ['practice', 'name', 'handle', 'phone', 'state', 'city', 'address', 'door', 'centre', 'consent', 'consentAt', 'sizeBy', 'letter', 'usual', 'height', 'waist', 'hip', 'thigh', 'length', 'fit', 'stringWaist', 'stringHip', 'photoWaist', 'photoHip', 'photoLeg'].forEach(k => { if (o[k] != null && o[k] !== '') keep[k] = o[k]; });
  go('o-' + create(Object.assign(keep, { repeat: true, history: [{ at: now(), text: 'Ordering again. Details and size copied from ' + (o.inv ? o.inv.no : 'their last order') }] })));
}
const photosLeft = o => o.photoWaist && !o.photosGone ? h('div', { className: 'warn' }, h('p', { style: 'margin:0 0 8px' }, 'You have their size now. You promised to delete their photos, so remove them from the chat and from your phone or computer. This page never kept them.'), btn('I deleted the photos', () => save(o.id, { photosGone: now() }, 'Photos deleted from the chat and the device'))) : null;
const msgBlockIf = (o, k) => o.refund ? msgBlock(o, k, true) : null;
function renderTrouble(o) {
  const b = [], paid = C.paidTotal(o) > 0;
  if (['paid', 'making', 'checked'].includes(o.stage)) b.push(btn("We're late", () => lateDialog(o)));
  if (['sent', 'done'].includes(o.stage)) b.push(btn("Doesn't fit: our mistake", () => save(o.id, { before: o.stage, stage: 'fixing', fault: 'ours', sent: { fixours: null } }, "Doesn't match the invoice. Our mistake")), btn("Doesn't fit: their number was off", () => save(o.id, { before: o.stage, stage: 'fixing', fault: 'buyer', sent: { fixbuyer: null } }, 'A measurement was off. One free adjustment')));
  if (paid && !['refund', 'closed'].includes(o.stage)) b.push(btn('They want a refund', () => refundDialog(o)));
  const ok = C.ALL.filter(s => o.inv || ['waitlist', 'sizing', 'sized', 'closed'].includes(s.k)), sel = h('select', { id: 'fixstage', onchange: () => { fieldSig = ''; save(o.id, { stage: sel.value }, 'Stage changed by hand to ' + C.stageName(sel.value)); } }, ok.map(s => h('option', { value: s.k, selected: s.k === o.stage }, s.name)));
  return h('section', {}, h('details', {}, h('summary', {}, 'Something went wrong'), b.length ? h('div', { className: 'acts', style: 'margin:4px 0 14px' }, b) : null, field('Pressed the wrong button? Set the stage by hand', sel)),
    (o.replies || []).length ? h('details', {}, h('summary', {}, 'What they sent'), h('ul', { className: 'hist' }, o.replies.slice().reverse().map(x => h('li', { style: 'white-space:pre-wrap' }, h('time', {}, C.day(x.at)), '\n' + x.text)))) : null,
    h('details', {}, h('summary', {}, 'History'), h('ul', { className: 'hist' }, (o.history || []).slice().reverse().map(x => h('li', {}, h('time', {}, new Date(x.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })), ' ', x.text)))));
}
const FIELDS = ['name', 'handle', 'phone', 'state', 'city', 'address', 'usual', 'waist', 'hip', 'thigh', 'length', 'fit', 'height', 'fee', 'price', 'notes', 'consent', 'items', 'sizeBy', 'letter', 'stringWaist', 'stringHip', 'photoWaist', 'photoHip', 'photoLeg'];
const sig = o => o.id + o.stage + peek + !!o.photosGone + JSON.stringify(FIELDS.map(k => o[k] == null ? '' : k === 'items' ? o[k].map(i => i.colour + i.qty) : o[k]));
// One group of details: 'colour', 'size', 'place' or 'extra'. The step you're on shows its own group; the rest sit under All details.
function renderFields(o, group) {
  const s = SF(o);
  const put = (k, v) => {
    const p = { [k]: v }; if (k === 'state' || k === 'city') { p.door = ''; p.centre = ''; }
    edit(o.id, p, null, { keepFields: true }); fieldSig = sig(get(o.id));
  };
  const inp = (label, k, opt = {}) => { const e = h(opt.area ? 'textarea' : 'input', Object.assign({ id: 'f-' + k, value: o[k] == null ? '' : o[k], rows: opt.area, onchange: () => put(k, opt.num ? C.num(e.value) : k === 'handle' ? C.cleanHandle(e.value) : e.value.trim()) }, opt.p)); return h('div', { className: opt.full ? 'full' : '' }, field(label, e)); };
  const dec = { inputMode: 'decimal' }, cols = [...new Set(s.colours.concat((o.items || []).map(i => i.colour)))];
  // Colours carry the same numbers as the message, because buyers answer with a number.
  const many = h('div', { className: 'qty' }), have = c => ((get(o.id).items || []).find(i => i.colour === c) || { qty: 0 }).qty;
  const setQty = (c, v) => { put('items', (get(o.id).items || []).filter(i => i.colour !== c).concat(v ? [{ colour: c, qty: v }] : []).sort((a, b) => cols.indexOf(a.colour) - cols.indexOf(b.colour))); };
  const pairsOf = () => many.replaceChildren(...cols.filter(have).map(c => { const out = h('output', {}, have(c)), step = d => { const v = Math.max(1, Math.min(9, have(c) + d)); if (v !== have(c)) { setQty(c, v); out.textContent = v; } };
    return h('div', {}, 'Pairs in ' + c, h('span', {}, btn('−', () => step(-1), '', { 'aria-label': 'One less ' + c }), out, btn('+', () => step(1), '', { 'aria-label': 'One more ' + c }))); }));
  const picks = cols.map((c, i) => { const n = s.colours.indexOf(c) + 1, e = h('input', { type: 'checkbox', id: 'f-col-' + i, checked: !!have(c), onchange: () => { setQty(c, e.checked ? 1 : 0); pairsOf(); } }); return h('label', { className: 'pick' }, e, (n ? n + '. ' : '') + c); });
  const fit = h('select', { id: 'f-fit', onchange: () => put('fit', fit.value) }, ['Relaxed', 'Closer'].map(f => h('option', { selected: (o.fit || 'Relaxed') === f }, f)));
  const state = stateSelect(o, 'f-state', () => put('state', state.value));
  const kind = C.sizeBy(o) || (o.custom ? 'body' : 'chart'), rad = [];
  const size = (text, k, l) => { const e = h('input', { type: 'radio', name: 'size-' + o.id, id: 'f-size-' + rad.length, checked: l ? kind === 'chart' && o.letter === l : kind === k, onchange: () => {
    const same = kind === k; if (!same) fieldSig = ''; edit(o.id, Object.assign({ sizeBy: k, custom: k === 'body' }, l && { letter: l }), null, same ? { keepFields: true } : { all: true }); if (same) fieldSig = sig(get(o.id)); } }); rad.push(h('label', { className: 'pick' }, e, text)); };
  C.LETTERS.filter(l => s.chart.some(r => r.letter === l)).forEach(l => size(l, 'chart', l)); size('Custom: photos and string', 'body'); size('Custom: a pair that fits', 'pair');
  const con = h('input', { type: 'checkbox', id: 'f-consent', checked: !!o.consent, onchange: () => put('consent', con.checked) });
  const G = {
    colour: () => { pairsOf(); return [h('fieldset', { className: 'picks' }, h('legend', {}, 'Colour'), picks), many]; },
    size: () => [h('fieldset', { className: 'picks' }, h('legend', {}, 'Size'), rad), h('div', { className: 'grid' }, ...({
      chart: [inp('Waist number on their trousers', 'usual', { num: 1, p: dec }), inp('Height', 'height', { p: { placeholder: "5'10 or 178 cm" } }), inp('Inside leg, if you know it', 'length', { num: 1, p: dec })],
      body: [inp('Height', 'height', { p: { placeholder: "5'10 or 178 cm" } }), inp('Waist number they wear', 'usual', { num: 1, p: dec }), inp('String waist, inches', 'stringWaist', { num: 1, p: dec }), inp('String hips, inches', 'stringHip', { num: 1, p: dec }), photoBox(o), inp('Photo waist', 'photoWaist', { num: 1, p: dec }), inp('Photo hips', 'photoHip', { num: 1, p: dec })],
      pair: [inp('Waist, flat', 'waist', { num: 1, p: dec }), inp('Hip, flat', 'hip', { num: 1, p: dec }), inp('Thigh, flat', 'thigh', { num: 1, p: dec }), inp('Inside leg', 'length', { num: 1, p: dec }), inp('Usual size', 'usual', { num: 1, p: dec }), h('div', {}, field('Fit', fit))],
    }[kind])), h('div', { id: 'sizebox' }), h('div', { id: 'photosleft' })],
    place: () => [h('div', { className: 'grid' }, inp('Name', 'name'), inp('WhatsApp number', 'phone', { p: { type: 'tel' } }), h('div', {}, field('State', state)), inp('City or town', 'city'), inp('Full address and a landmark', 'address', { area: 2, full: 1 })), h('div', { id: 'doorbox' })],
    extra: () => [h('div', { className: 'grid' }, inp('TikTok name', 'handle'), inp('Delivery fee, if different', 'fee', { num: 1, p: { inputMode: 'numeric', placeholder: '0 if they collect from you' } }), inp('Notes', 'notes', { area: 2, full: 1 })), h('label', { className: 'check' }, con, 'They said yes to messages')],
  };
  return G[group]();
}
// The size in words: the letter or number, the finished measurements, and anything to check first.
function sizeCard(z, bad) {
  const full = z && z.thigh && z.length;
  return [z && h('div', { className: 'size' }, h('span', { className: 'num' }, z.by === 'chart' ? z.letter : z.size || '?'), h('div', {}, h('b', {}, z.by === 'chart' ? 'Waist size ' + z.size + ' on the chart' : z.size ? 'Nearest waist size on the chart' : 'Outside the chart'), z.notes.map(n => h('div', { className: 'small' }, n)))),
    z && full ? h('p', { className: 'ok' }, 'Finished pair, all the way round: waist ' + C.inch(z.waist) + ', hip ' + C.inch(z.hip) + ', thigh ' + C.inch(z.thigh) + (z.hem ? ', hem ' + C.inch(z.hem) : '') + '. Inside leg ' + C.inch(z.length) + '. All in inches.') : null,
    bad.length ? h('p', { className: 'warn' }, bad.join(' ')) : null].filter(Boolean);
}
function renderSize(o) {
  const s = SF(o), z = C.sizing(o, s.chart), box = $('#sizebox'), door = $('#doorbox'), left = $('#photosleft'), on = !!INPUTS[viewOf(o).stage];
  if (box) box.replaceChildren(...sizeCard(z, on ? [] : C.measureProblems(o, s.chart)));
  if (left) left.replaceChildren(...[C.isSized(o) && !C.measureProblems(o, s.chart).length && photosLeft(o)].filter(Boolean));
  if (door && !door.contains(document.activeElement)) door.replaceChildren(...[doorBox(o, s)].filter(Boolean));
}
function renderDetail(opt = {}) {
  const box = $('#detail'), o = openId && get(openId); box.hidden = !openId; if (!openId) { box.replaceChildren(); return; }
  if (!o) { box.replaceChildren(h('section', {}, h('p', {}, haveOrders ? "This order isn't here any more." : 'Opening the order…'), btn('All orders', () => go('orders')))); fieldSig = ''; return; }
  const focus = document.activeElement, step = { waitlist: 'colour', sizing: 'size', sized: 'place' }[viewOf(o).stage], typing = e => ['TEXTAREA', 'INPUT', 'SELECT'].includes(e.tagName);
  if (!$('#d-next') || box.dataset.id !== o.id) {
    box.dataset.id = o.id; stepBox = h('div', { id: 'd-step' }); fieldSig = '';
    box.replaceChildren(h('section', { className: 'dhead', id: 'd-head' }), h('div', { id: 'd-next' }), h('div', { id: 'd-inv' }), h('section', { id: 'd-all' }, h('details', { id: 'alldetails' }, h('summary', {}, 'All details'), h('div', { id: 'd-fields' }))), h('div', { id: 'd-trouble' }));
    $('#d-next').addEventListener('focusout', e => { if (typing(e.target)) render({ keepFields: true }); });
  }
  const F = $('#d-fields'), contact = [o.practice && 'Made-up details', o.handle && '@' + o.handle, o.phone, C.place(o)].filter(Boolean).join(', ');
  $('#d-head').replaceChildren(...[h('div', { className: 'dtop' }, btn('All orders', () => go('orders'), 'link back'), btn('Delete order', () => removeDialog(o), 'link del')), h('h2', {}, C.label(o)), h('div', {}, contact), bar(o), progress(o)].filter(Boolean));
  const N = $('#d-next'), inside = N.contains(focus);
  // The details are built before the card that shows them. A field you're typing in is never rebuilt under you.
  const busy = e => e.contains(focus) && typing(focus) && !opt.all && !moved;
  if (!opt.keepFields && fieldSig !== sig(o) && !busy(F) && !busy(stepBox)) {
    stepBox.replaceChildren(...(step ? renderFields(o, step) : []));
    F.replaceChildren(...[['colour', 'Colour'], ['size', 'Size'], ['place', 'Buyer and delivery'], ['extra', 'Other']].filter(([k]) => k !== step).map(([k, n]) => h('div', { className: 'group' }, h('h4', {}, n), renderFields(o, k))));
    if (focus.id && !focus.isConnected && F.querySelector('#' + focus.id)) F.querySelector('#' + focus.id).focus({ preventScroll: true });
    fieldSig = sig(o);
  }
  if (!busy(N)) {
    N.replaceChildren(renderNext(o)); const slot = $('#stepfields'); if (slot) slot.replaceWith(stepBox);
    if (moved) { const g = N.querySelector('h3'); g.tabIndex = -1; $('#d-head').scrollIntoView({ block: 'start' }); g.focus({ preventScroll: true }); }
    else if (inside) { const again = focus.isConnected ? focus : focus.id && document.getElementById(focus.id), t = again || N.querySelector('h3'); if (!again) t.tabIndex = -1; t.focus({ preventScroll: true }); }
    moved = false;
  } else if (stepBox.contains(focus)) {
    // Typing in a field: the message above still follows what's typed, and the field itself isn't touched.
    const now = N.querySelectorAll('.parts > li'), next = renderNext(o).querySelectorAll('.parts > li');
    if (now.length === next.length) now.forEach((li, i) => { if (!li.contains(stepBox)) li.replaceWith(next[i]); });
  }
  $('#d-inv').replaceChildren(...(o.inv ? [h('section', { className: 'sec' }, invoiceCard(o))] : []));
  renderSize(o); renderNeed(o);
  const tr = $('#d-trouble'), was = [...tr.querySelectorAll('details')].map(d => d.open); tr.replaceChildren(renderTrouble(o)); tr.querySelectorAll('details').forEach((d, i) => { d.open = !!was[i]; });
}
let stepBox = null;
function draw(opt) { if (!$('#view-sales').hidden) tools.sales(); $('#brand').textContent = haveSettings ? S().brand + ' orders' : 'Order book'; renderList(); renderDetail(opt); }
$('#search').addEventListener('input', e => { query = e.target.value; renderList(); });

/* ---------- setup ---------- */
function shopTexts(s) {
  return [
    ['Greeting, sent by itself', `Hi, welcome to ${s.brand}. We make one trouser, the gurkha, in your size. Each pair is a pre-order.\n\n${s.selling ? "I'll send you the price and the ready date before you pay anything." : "Pre-orders aren't open yet, but I can take your colour and size now. There's nothing to pay."}\n\nStep 1 of 3. Which colour do you want?\n\n${C.colourList(s)}\n\nReply with the number.`],
    ['/size', C.blank('sizea', s)],
    ['/custom', C.blank('shots', s)],
    ['/where', C.blank('place', s)],
    ['/price', s.price ? `Each pair is ${C.money(s.price)}, plus delivery. It's a pre-order, so your pair is made after you pay. I'll send an invoice with the full total before you pay anything.` : "I'll share the price and the ready date when pre-orders open. There's nothing to pay before then."],
    ['/wrong', "If the pair doesn't match your invoice, we fix it, remake it or refund you. If a number you sent was off, we adjust it once for free and you pay for delivery."],
  ];
}
function renderSetup() {
  const v = $('#view-setup'); if (!haveSettings) { v.replaceChildren(h('p', { className: 'empty' }, 'Opening your setup…')); return; }
  const s = S();
  const put = p => saveSettings(p).then(() => toast('Saved'));
  const inp = (label, get, set, p = {}) => { const e = h(p.rows ? 'textarea' : 'input', Object.assign({ value: get == null ? '' : get, onchange: () => put(set(p.n ? C.num(e.value) : e.value.trim())) }, p)); return field(label, e); };
  const n = { n: 1, inputMode: 'numeric' }, chk = h('input', { type: 'checkbox', id: 's-sell', checked: !!s.selling, onchange: () => { put({ selling: chk.checked }); render(); renderSetup(); } });
  const plan = h('select', { id: 's-plan', onchange: () => { put({ payPlan: plan.value }); renderSetup(); } }, h('option', { value: 'full', selected: s.payPlan === 'full' }, 'Full payment first'), h('option', { value: 'deposit', selected: s.payPlan === 'deposit' }, 'Part first, the rest before delivery'));
  const need = [!s.price && 'your price', !s.makeDays && 'days to make a pair', !(s.account.bank && s.account.number) && !s.payLink && 'your bank account'].filter(Boolean);
  const from = h('select', { id: 's-from', onchange: () => { put({ sendFrom: from.value }); renderSetup(); } }, Object.keys(C.ROUTES).map(x => h('option', { selected: x === s.sendFrom }, x)));
  const zones = C.ROUTES[s.sendFrom].map((z, i) => h('div', {}, inp(z.zone + ', ₦', ((s.fees[s.sendFrom] || {})[z.zone]) ?? z.fee, x => ({ fees: { [s.sendFrom]: { [z.zone]: x } } }), { id: 'z-f' + i, n: 1, inputMode: 'numeric' }), h('p', { className: 'small', style: 'margin:3px 0 0' }, z.courier)));
  const known = live().filter(o => o.state), lag = known.filter(o => o.state === 'Lagos').length;
  const chart = h('div', { className: 'chart' }, h('table', {}, h('thead', {}, h('tr', {}, ['Letter', 'Size', 'Waist', 'Hip', 'Thigh', 'Hem'].map(x => h('th', {}, x)))), h('tbody', {}, s.chart.map((r, i) => h('tr', {}, h('td', {}, h('select', { id: 'c-letter' + i, 'aria-label': 'letter, size ' + r.size, onchange: e => put({ chart: S().chart.map((y, j) => j === i ? Object.assign({}, y, { letter: e.target.value }) : y) }) }, C.LETTERS.map(l => h('option', { selected: r.letter === l }, l)))), ['size', 'waist', 'hip', 'thigh', 'hem'].map(k => h('td', {}, h('input', { id: 'c-' + k + i, value: r[k], inputMode: 'decimal', 'aria-label': k + ', size ' + r.size, onchange: e => { const x = C.num(e.target.value); if (x) put({ chart: S().chart.map((y, j) => j === i ? Object.assign({}, y, { [k]: x }) : y) }); } }))))))));
  const tpls = Object.keys(C.T).map(k => { const ta = h('textarea', { id: 't-' + k, rows: 6, value: s.tpl[k] || C.T[k].text, 'aria-label': C.T[k].name, onchange: () => put({ tpl: { [k]: ta.value.trim() === C.T[k].text ? '' : ta.value.trim() } }) }); return h('details', {}, h('summary', {}, C.T[k].name), ta, btn('Put the first version back', () => { ta.value = C.T[k].text; put({ tpl: { [k]: '' } }); }, 'link')); });
  v.replaceChildren(h('div', { className: 'setup' },
    h('div', {},
      h('fieldset', {}, h('legend', {}, 'Your shop'), h('div', { className: 'grid' }, inp('Brand name', s.brand, x => ({ brand: x || 'Wexley' }), { id: 's-brand' }), inp('Product', s.product, x => ({ product: x || C.DEFAULTS.product }), { id: 's-product' }), inp('Your WhatsApp', s.whatsapp, x => ({ whatsapp: x }), { id: 's-wa', type: 'tel' }), inp("Tailor's WhatsApp", s.tailorPhone, x => ({ tailorPhone: x }), { id: 's-tailor', type: 'tel' }), h('div', { className: 'full' }, inp('Colours, with commas between', s.colours.join(', '), x => ({ colours: x.split(',').map(c => c.trim()).filter(Boolean) }), { id: 's-col' })))),
      h('fieldset', {}, h('legend', {}, 'Selling'), h('label', { className: 'check' }, chk, 'Pre-orders are open'), need.length ? h('p', { className: 'warn', style: 'margin-bottom:12px' }, 'Before you open pre-orders, add ' + need.join(', ') + '.') : null,
        h('div', { className: 'grid' }, inp('Price of one pair, ₦', s.price, x => ({ price: x }), Object.assign({ id: 's-price' }, n)), inp('Days to make a pair', s.makeDays, x => ({ makeDays: x }), Object.assign({ id: 's-days' }, n)), h('div', { className: 'full' }, field('Payment', plan)), s.payPlan === 'deposit' ? inp('Percent paid first', s.depositPct, x => ({ depositPct: Math.min(100, Math.max(10, x || 70)) }), Object.assign({ id: 's-pct' }, n)) : null, inp('Hours to pay an invoice', s.payHours, x => ({ payHours: x || 48 }), Object.assign({ id: 's-hours' }, n)))),
      h('fieldset', {}, h('legend', {}, 'Where buyers pay'), h('div', { className: 'grid' },  inp('Bank', s.account.bank, x => ({ account: { bank: x } }), { id: 's-bank' }), inp('Account number', s.account.number, x => ({ account: { number: x } }), { id: 's-acc', inputMode: 'numeric' }), h('div', { className: 'full' }, inp('Account name', s.account.name, x => ({ account: { name: x } }), { id: 's-accname' })), h('div', { className: 'full' }, inp('Card payment link, if you have one', s.payLink, x => ({ payLink: x }), { id: 's-link', type: 'url' })))),
      h('fieldset', {}, h('legend', {}, 'Delivery fees'), field('You send from', from), h('p', { className: 'small', style: 'margin:10px 0 12px' }, 'These are suggested fees, from quotes read on 27 December 2026. Change any of them, and check them again each month. The order picks the fee from the buyer\u2019s state.'), h('div', { className: 'grid' }, zones), h('p', { className: 'small', style: 'margin:12px 0 0' }, known.length ? lag + ' of ' + known.length + ' buyers so far are in Lagos. ' : '', 'If more than about 1 in 4 orders go to Lagos, sending from Ibadan costs less overall.'))),
    h('div', {},
      h('fieldset', {}, h('legend', {}, 'Paste into WhatsApp Business'), h('p', { className: 'small' }, 'In the app, find Greeting message and Quick replies under the business tools.'), shopTexts(s).map(([t, x]) => h('div', { className: 'copy' }, h('b', {}, t), h('pre', {}, x), btn('Copy', () => copy(x))))),
      h('fieldset', {}, h('legend', {}, 'Size chart'), h('p', { className: 'small' }, "Finished trousers, in inches, all the way round. Correct it with your tailor before anyone pays."), chart, h('label', { className: 'check', style: 'margin-top:10px' }, h('input', { type: 'checkbox', id: 's-chart', checked: !!s.chartChecked, onchange: e => put({ chartChecked: e.target.checked }) }), 'My tailor has checked this chart')),
      h('fieldset', {}, h('legend', {}, 'Notes for the tailor'), h('p', { className: 'small' }, 'These go on every size sheet.'), inp('One per line', s.tailorNotes, x => ({ tailorNotes: x }), { id: 's-tnotes', rows: 5 })),
      h('fieldset', {}, h('legend', {}, 'Terms on the invoice'), inp('One per line. Lines about refunds print very small at the bottom', s.terms, x => ({ terms: x }), { id: 's-terms', rows: 11 })),
      h('fieldset', {}, h('legend', {}, 'Message wording'), h('p', { className: 'small' }, 'Words in {brackets} fill in from the order. Keep them as they are.'), tpls),
      h('fieldset', {}, h('legend', {}, 'Practice, backup and sign out'), h('p', { className: 'small' }, 'A practice order uses made-up prices and a made-up account. It never counts in your totals.'), h('div', { className: 'acts' }, btn('Start a practice order', practice), btn('Save all orders as a sheet', exportCsv), h('form', { method: 'post', action: document.body.dataset.base + '/logout' }, h('button', { type: 'submit', style: 'width:100%' }, lab('Sign out'))))))));
}
async function exportCsv() {
  const cols = ['name', 'handle', 'phone', 'stage', 'colours', 'size by', 'letter', 'usual', 'height', 'finished waist', 'finished hip', 'finished thigh', 'finished inside leg', 'state', 'city', 'address', 'invoice', 'total', 'paid', 'readyBy', 'courier', 'tracking', 'created', 'size chart', 'notes'];
  const cell = x => { let t = String(x == null ? '' : x); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  const fin = { 'finished waist': 'waist', 'finished hip': 'hip', 'finished thigh': 'thigh', 'finished inside leg': 'length' };
  const rows = live().map(o => cols.map(c => cell(fin[c] ? (C.sizing(o, S().chart) || {})[fin[c]] : c === 'size by' ? C.BY[C.sizeBy(o)] : c === 'stage' ? C.stageName(o.stage) : c === 'size chart' ? o.chartSent : c === 'colours' ? C.itemText(o) : c === 'invoice' ? o.inv && o.inv.no : c === 'total' ? o.inv && o.inv.total : c === 'paid' ? C.paidTotal(o) || '' : o[c])).join(','));
  try { await downloads.save({ filename: 'orders ' + fmtInput(new Date()) + '.csv', data: '\ufeff' + [cols.join(',')].concat(rows).join('\r\n') }); toast('Saved'); } catch (e) { if (!e || e.code !== 'declined') toast("The sheet didn't save. Try again."); }
}

/* ---------- messages, sizes and delivery, without opening an order ---------- */
const sizeIn = { cm: false }, dest = { state: '', city: '' };
const copyBox = text => h('div', { className: 'copy' }, h('pre', {}, text), btn('Copy', () => copy(text)));
let range = 'month';
const RANGES = { week: 'This week', month: 'This month', all: 'All time' };
const since = k => { const d = new Date(); d.setHours(0, 0, 0, 0); if (k === 'week') d.setDate(d.getDate() - (d.getDay() + 6) % 7); else if (k === 'month') d.setDate(1); else return null; return d; };
const many1 = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
// Bars with their name and number beside them, so nothing depends on colour or on hovering.
const bars = (rows, unit, onclick) => { const top = Math.max(...rows.map(r => r[1])); return h('table', { className: 'bars' }, h('tbody', {}, rows.map(([n, v, k]) => h('tr', {}, h('th', { scope: 'row' }, onclick ? btn(n, () => onclick(k), 'link') : n), h('td', { className: 'track', 'aria-hidden': 'true' }, h('i', { style: 'width:' + Math.max(2, v / top * 100) + '%' })), h('td', { className: 'v' }, unit ? many1(v, unit) : v))))); };
// Chart A against chart B, over all time. Shares only show once both have gone to enough buyers for them to mean something.
function chartResult() {
  const t = C.chartTest(live()), cell = (k, w) => h('td', {}, h('b', {}, t[k][w]), t.enough && w !== 'got' ? ' (' + Math.round(t[k][w] / t[k].got * 100) + '%)' : '');
  const say = !t.enough ? 'Too early to tell. Each chart needs to go to ' + C.ENOUGH + ' buyers first.' : !t.ahead ? 'Both charts have the same share of buyers who paid.' : 'Chart ' + t.ahead + ' has the bigger share of buyers who paid.' + (t.sure ? ' The gap is bigger than luck usually makes.' : ' The gap is small enough to be luck, so keep both going.');
  return h('div', { className: 'best one' }, h('section', {}, h('p', { className: 'say' }, say),
    h('table', { className: 'versus' }, h('thead', {}, h('tr', {}, h('td', {}), h('th', { scope: 'col' }, 'Chart A', h('small', {}, CHARTS.A.about)), h('th', { scope: 'col' }, 'Chart B', h('small', {}, CHARTS.B.about)))),
      h('tbody', {}, [['got', 'Buyers who got it'], ['size', 'Sent a size back'], ['paid', 'Paid']].map(([w, n]) => h('tr', {}, h('th', { scope: 'row' }, n), cell('A', w), cell('B', w))))),
    h('p', { className: 'small', style: 'margin:12px 0 0' }, 'All time. A buyer counts under the first chart you sent them. If you delete an order, it leaves these counts too.')));
}
const tools = {
  sales() {
    const v = $('#view-sales'), from = since(range), x = C.stats(live(), from), none = !x.orders, when = { week: ' this week', month: ' this month', all: ' yet' }[range], keep = document.activeElement;
    const tile = (n, val, more, cls) => h('div', { className: cls || '' }, h('dt', {}, n), h('dd', {}, val, more && h('small', {}, more)));
    const pick = h('div', { className: 'stages', role: 'group', 'aria-label': 'Show sales for' }, Object.keys(RANGES).map(k => btn(RANGES[k], () => { range = k; tools.sales(); }, '', { id: 'r-' + k, 'aria-pressed': String(range === k) })));
    const body = !haveOrders ? [h('p', { className: 'empty' }, 'Opening your orders…')] : !live().length ? [h('p', { className: 'empty' }, 'No orders yet, so there\u2019s nothing to count. A sale shows here once you record its payment. Practice orders are never counted.')] : [
      pick,
      h('p', { className: 'small' }, (from ? 'From ' + C.day(from) + '. ' : '') + 'A sale counts from the payment date you record.'),
      none && !x.money ? h('p', { className: 'nosales' }, 'No sales' + when + '.') : h('dl', { className: 'tiles' }, tile('Trouser money', C.money(x.goods), null, 'big'), tile('Pairs sold', x.pairs, 'in ' + many1(x.orders, 'order')), tile('Delivery fees', C.money(x.fees), 'kept apart from trouser money')),
      x.extra ? h('p', { className: 'small' }, C.money(x.extra) + ' more was paid than the invoices asked for. It isn\u2019t in the totals above.') : null,
      x.refunds ? h('p', { className: 'small' }, 'Left out: ' + many1(x.refunds, 'refunded order') + ', ' + C.money(x.refunded) + ' given back' + (x.kept ? ' and ' + C.money(x.kept) + ' kept' : '') + '.') : null,
      none ? null : h('div', { className: 'best' }, [['Pairs by colour', x.colours], ['Pairs by size', x.sizes], ['Pairs by state', x.states]].map(([n, m]) => h('section', {}, h('h3', {}, n), bars(m.slice(0, 6), 'pair'), m.length > 6 ? h('p', { className: 'small' }, 'And ' + (m.length - 6) + ' more with ' + many1(m.slice(6).reduce((a, r) => a + r[1], 0), 'pair') + '.') : null))),
      h('h2', {}, 'Right now'),
      h('dl', { className: 'tiles' }, tile('Waiting for payment', C.money(x.waiting), many1(x.unpaid, 'invoice') + ' not paid yet'), x.balance ? tile('Balances to collect', C.money(x.balance), 'on orders already sold') : null),
      h('div', { className: 'best one' }, h('section', {}, h('h3', {}, 'Orders at each stage'), bars(C.ALL.map(s => [s.name, live().filter(o => o.stage === s.k).length, s.k]).filter(r => r[1]), '', k => { filter = k; go('orders'); }))),
      h('h2', {}, 'Size chart test'), chartResult()];
    v.replaceChildren(h('h2', {}, 'Sales'), ...body.filter(Boolean)); if (keep && keep.id && !keep.isConnected) { const e = document.getElementById(keep.id); if (e) e.focus({ preventScroll: true }); }
  },
  messages() {
    const s = S(); let n = 0;
    $('#view-messages').replaceChildren(h('h2', {}, 'What to send, in order'), h('p', {}, 'The words in [brackets] are gaps for you to fill in. To have them filled in for you, copy the message from the buyer’s order.'),
      h('p', {}, h('a', { href: '#guide' }, 'See how a whole order works')),
      ...C.FLOW.map(([phase, list]) => h('section', { className: 'flow' }, h('h3', {}, phase), list.map(([k, when]) => h('details', { id: 'm-' + k }, h('summary', {}, h('span', {}, h('b', {}, ++n + '. ' + C.T[k].name), h('small', {}, when))), copyBox(C.blank(k, s)))))),
      h('p', { className: 'small' }, 'You can change any wording in ', h('a', { href: '#setup' }, 'Setup'), '.'));
  },
  sizes() {
    const s = S(), svg = (tag, at, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
    const T = [['waist', 'Waist', 'Straight across the top, from edge to edge.', [8, 91, 2.5, 2.5]], ['hip', 'Hip', 'Across the widest part, below the pockets. Open any pleats first.', [3, 98, 17, 17]], ['thigh', 'Thigh', 'Across one leg, just below the crotch.', [2, 49, 33, 33]], ['length', 'Inside leg', 'From the crotch down the inside seam to the hem.', [49, 41, 31, 98.5]]];
    const lines = T.map(([k, , , [x1, x2, y1, y2]], i) => svg('line', { id: 'l-' + k, x1, x2, y1, y2, class: i ? '' : 'on' })), out = h('div', { id: 'sizeout', role: 'status' });
    const check = () => {
      const o = { sizeBy: 'pair', fit: sizeIn.fit }; T.forEach(([k]) => { const v = C.num(sizeIn[k]); o[k] = v && sizeIn.cm ? Math.round(v / 2.54 * 4) / 4 : v; });
      const bad = T.some(([k]) => o[k]) ? C.measureProblems(o, s.chart) : [];
      out.replaceChildren(...sizeCard(!bad.length && C.sizing(o, s.chart), bad));
    };
    const unit = h('select', { id: 'z-unit', onchange: () => { sizeIn.cm = unit.value === 'cm'; check(); } }, h('option', { value: 'in' }, 'Inches'), h('option', { value: 'cm', selected: sizeIn.cm }, 'Centimetres'));
    const fit = h('select', { id: 'z-fit', onchange: () => { sizeIn.fit = fit.value; check(); } }, ['Relaxed', 'Closer'].map(f => h('option', { selected: sizeIn.fit === f }, f)));
    $('#view-sizes').replaceChildren(
      h('h2', {}, 'S to XXL ', s.chartChecked ? null : h('span', { className: 'tag' }, 'Draft')), h('p', {}, 'The buyer picks a letter. The number they wear now sets the waist, because one letter covers several.' + (s.chartChecked ? '' : ' These are a draft until your tailor corrects them.')),
      h('div', { className: 'chart read' }, h('table', {}, h('thead', {}, h('tr', {}, ['Letter', 'Waist they wear', 'Hips, body'].map(x => h('th', {}, x)))), h('tbody', {}, C.letterChart(s.chart).map(r => h('tr', {}, h('td', {}, h('b', {}, r.letter)), h('td', {}, r.from + ' to ' + r.to), h('td', {}, r.hipFrom + ' to ' + r.hipTo)))))),
      h('div', { className: 'narrow' }, h('h3', {}, 'Pictures to send'), h('p', {}, 'Chart A asks for the number on the trousers they wear now. Chart B shows waist and hips. Both follow the numbers in Setup, and each order tells you which one to send.'), chartButtons('A'), chartButtons('B')),
      h('h2', {}, 'Custom size from photos'), h('p', {}, 'Two photos beside a plain A4 sheet, their height, and a string around the waist and hips. Photos taken at home are about 1.5 inches out on average, and can be more than 3 inches out. So the string sets the waist, and the photos catch a mistake.'),
      h('div', { className: 'acts narrow' }, btn('Try it with two photos', () => openPhotos(null))),
      h('h2', {}, 'Measure a pair that fits'), h('p', {}, 'The most exact way. Use a pair that already fits, not the body and not stretchy jeans. Zip and button it, lay it flat, and measure straight across. The book does the doubling.'),
      h('div', { className: 'tape' }, h('div', { className: 'pic' }, h('img', { src: '/trouser-files/flat.webp', alt: 'Beige trousers laid flat, with lines showing where to measure' }), svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, ...lines)),
        h('div', {}, h('div', { className: 'grid' }, field('Unit', unit), field('Fit', fit)), T.map(([k, n, tip], i) => h('div', { className: 'f' }, h('label', { htmlFor: 'z-' + k }, n), h('p', { id: 'z-' + k + '-t', className: 'small' }, tip), h('input', { id: 'z-' + k, inputMode: 'decimal', value: sizeIn[k] || '', 'aria-describedby': 'z-' + k + '-t', onfocus: () => lines.forEach((l, j) => l.classList.toggle('on', i === j)), oninput: e => { sizeIn[k] = e.target.value; check(); } }))), out,
          h('p', { className: 'small' }, 'Nothing here is saved. To keep a buyer’s numbers, put them in the order.'))),
      h('h2', {}, 'Finished trousers'), 
      h('p', {}, 'What the tailor makes for each size, in inches, all the way round.'),
      h('div', { className: 'chart read' }, h('table', {}, h('thead', {}, h('tr', {}, ['Size', 'Letter', 'Waist', 'Hip', 'Thigh', 'Hem'].map(x => h('th', {}, x)))), h('tbody', {}, s.chart.map(r => h('tr', {}, ['size', 'letter', 'waist', 'hip', 'thigh', 'hem'].map(k => h('td', {}, k === 'size' ? h('b', {}, r[k]) : r[k]))))))),
      h('p', { className: 'small', style: 'margin-top:10px' }, 'You can change the chart in ', h('a', { href: '#setup' }, 'Setup'), '.')); check();
  },
  delivery() {
    const s = S(), out = h('div', { id: 'feeout', 'aria-live': 'polite' });
    const show = () => {
      if (!dest.state) { out.replaceChildren(h('p', { className: 'empty' }, 'Pick a state to see the fee.')); return; }
      const R = Object.keys(C.ROUTES).map(from => ({ from, r: C.route(dest, Object.assign({}, s, { sendFrom: from })) })), low = Math.min(...R.map(x => x.r.fee)), same = R.every(x => x.r.fee === low);
      out.replaceChildren(h('div', { className: 'cards' }, R.map(({ from, r }) => {
        const how = r.how === 'door' ? 'To the door' : r.how ? 'They collect it from a centre' : 'Add the city to see if it goes to the door', towns = r.courier === C.GIG ? C.doorTowns(dest.state) : [];
        const text = 'Delivery to ' + C.place(dest) + ' is ' + (r.fee ? C.money(r.fee) : 'free') + '. ' + C.howText(dest, r) + '.';
        return h('div', {}, h('h3', {}, 'From ' + from), h('p', { className: 'fee num' }, r.fee ? C.money(r.fee) : 'Free'), h('p', {}, h('b', {}, r.courier), h('br'), how), !same && r.fee === low ? h('p', { className: 'ok' }, h('b', {}, 'Cheaper by ' + C.money(Math.max(...R.map(x => x.r.fee)) - low))) : null, from === s.sendFrom ? h('p', { className: 'small' }, 'You send from here now, so invoices use this fee.') : null,
          r.how === 'centre' && !r.checked ? h('p', { className: 'warn' }, dest.city + ' isn’t on GIG’s list for the door.' + (towns.length ? ' In ' + dest.state + ' the list has ' + towns.join(', ') + '.' : '') + ' Ask them before you promise it.') : null,
          r.how ? h('div', { className: 'acts' }, btn('Copy for the buyer', () => copy(text))) : null);
      })));
    };
    const st = h('select', { id: 'd-state', onchange: () => { dest.state = st.value; show(); } }, h('option', { value: '' }, 'Choose'), C.STATES.map(x => h('option', { selected: dest.state === x }, x))), ct = h('input', { id: 'd-city', value: dest.city, oninput: () => { dest.city = ct.value.trim(); show(); } });
    $('#view-delivery').replaceChildren(h('h2', {}, 'What delivery costs'), h('div', { className: 'grid narrow' }, field('State', st), field('City or town', ct)), out,
      h('p', { className: 'small' }, 'For one pair. The fees come from ', h('a', { href: '#setup' }, 'Setup'), ', where you can change them. Pick Abuja or Ibadan under "You send from" to see that city’s list.')); show();
  },
};

/* ---------- start ---------- */
route();
(() => {
  downloads = self.orderStore.downloads; db = self.orderStore.db;
  let timer = setTimeout(() => notice("Your orders can't be reached yet. Check your connection. This page keeps trying."), 10000);
  const settled = () => { if (haveOrders && haveSettings) { clearTimeout(timer); if (!canSave) { canSave = true; $('#add').disabled = false; } } };
  const lost = e => { clearTimeout(timer); console.error(e); notice('The connection to your orders was lost. Open the page again.'); };
  db.doc('settings/main').onSnapshot(s => { if (s.metadata.fromCache && !s.exists) return; if (s.metadata.hasPendingWrites) return; raw = s.exists ? JSON.parse(JSON.stringify(s.data())) : {}; const firstTime = !haveSettings; haveSettings = true; settled(); render(); if (location.hash === '#setup' && (firstTime || !$('#view-setup').contains(document.activeElement))) renderSetup(); const at = location.hash.slice(1); if (tools[at] && (firstTime || !$('#view-' + at).contains(document.activeElement))) tools[at](); }, lost);
  db.collection('orders').limit(1000).onSnapshot(s => { if (s.metadata.fromCache && s.empty) return; const pend = s.metadata.hasPendingWrites; if (!pend) { const old = new Map(orders.map(o => [o.id, o])); orders = s.docs.map(d => { const v = JSON.parse(JSON.stringify(d.data())), o = old.get(d.id) || {}; for (const k in o) if (!(k in v)) delete o[k]; return Object.assign(o, v, { id: d.id }); }); } haveOrders = true; if (!s.metadata.fromCache) settled(); render(); }, lost);
})();
setInterval(() => { if (haveOrders && !document.hidden) renderList(); }, 60000);
}
