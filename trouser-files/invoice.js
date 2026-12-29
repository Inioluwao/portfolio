// Draws the invoice (or receipt, once paid) as an A5 PDF. Needs jspdf.umd.min.js and fonts.js.
window.drawInvoice = function (o, S) {
  const C = window.Core, inv = o.inv, { jsPDF } = window.jspdf, F = window.INVOICE_FONTS;
  const d = new jsPDF({ unit: 'mm', format: 'a5' });
  [['reg', 'normal', 'LF'], ['bold', 'bold', 'LF'], ['anton', 'normal', 'AN']].forEach(([k, st, fam]) => { d.addFileToVFS(k + '.ttf', F[k]); d.addFont(k + '.ttf', fam, st); });
  const W = 148, M = 12, R = W - M, red = [116, 11, 25], cream = [240, 232, 213], ink = [36, 20, 18], soft = [110, 92, 84];
  const paid = C.paidTotal(o), left = Math.max(0, inv.total - paid), full = left === 0, receipt = paid > 0, word = receipt ? 'Receipt' : 'Invoice', head = receipt ? 'Pre-order receipt' : 'Pre-order invoice';
  const nfc = t => String(t == null ? '' : t).normalize('NFC');
  const txt = (t, x, y, opt = {}) => { d.setFont(opt.f || 'LF', opt.b ? 'bold' : 'normal'); d.setFontSize(opt.s || 9.5); d.setTextColor(...(opt.c || ink)); d.text(nfc(t), x, y, { align: opt.a || 'left', maxWidth: opt.w }); };
  const wrap = (t, w, s = 9.5) => { d.setFont('LF', 'normal'); d.setFontSize(s); return d.splitTextToSize(nfc(t), w); };
  d.setProperties({ title: word + ' ' + inv.no, author: S.brand });
  d.setFillColor(...red); d.rect(0, 0, W, 30, 'F');
  txt(S.brand.toUpperCase(), M, 19.5, { f: 'AN', s: 26, c: cream });
  txt(head, R, 14, { a: 'right', s: 12, b: 1, c: cream });
  txt(inv.no, R, 20.5, { a: 'right', s: 11, c: cream });
  let y = 39;
  if (o.practice) { txt('Practice only. Nothing to pay.', M, y, { b: 1, c: red }); y += 7; }
  txt('For', M, y, { c: soft, s: 8.5 }); txt('Date', 72, y, { c: soft, s: 8.5 }); txt(full ? 'Paid' : 'Pay by', 105, y, { c: soft, s: 8.5 }); y += 5;
  const nm = wrap(inv.name, 60, 10.5); txt(nm[0], M, y, { b: 1, s: 10.5 });
  const lastPay = (o.payments || []).slice(-1)[0];
  txt(C.longDay(inv.at), 72, y, { s: 8.5 }); txt(C.longDay(full && lastPay ? lastPay.at : inv.payBy), 105, y, { s: 8.5 });
  if (inv.phone) { y += 4.8; txt(inv.phone, M, y, { c: soft }); }
  y += 9; d.setDrawColor(...red); d.setLineWidth(0.5); d.line(M, y, R, y); y += 6;
  const row = (a, b, opt = {}) => { txt(a, M, y, opt); txt(b, R, y, Object.assign({}, opt, { a: 'right' })); y += opt.h || 6; };
  inv.items.forEach(i => row(i.qty + ' x ' + i.colour + ' ' + C.productName(inv.product) + ', made to your size' + (i.qty > 1 ? ' at ' + C.money(inv.price) : ''), C.money(inv.price * i.qty)));
  row('Delivery: ' + inv.zone, inv.fee ? C.money(inv.fee) : 'Free', { h: inv.how ? 4.6 : 6 });
  if (inv.how) wrap(inv.how, 95, 8).forEach((t, i, a) => { txt(t, M, y, { s: 8, c: soft }); y += i === a.length - 1 ? 6 : 3.8; });
  d.setLineWidth(0.2); d.line(M, y - 2, R, y - 2); y += 4;
  row('Total', C.money(inv.total), { b: 1, s: 14, h: 7 });
  if (receipt) { row('Paid, thank you', C.money(paid)); if (left) row('Left to pay before delivery', C.money(left), { b: 1, c: red }); }
  else if (inv.balance) { row('Pay now', C.money(inv.dueNow), { b: 1, c: red }); row('Before delivery', C.money(inv.balance)); }
  y += 2; d.setFillColor(...cream); d.rect(M, y, R - M, 19, 'F'); y += 5.5;
  txt('Your measurements, in inches', M + 4, y, { b: 1, s: 8.5 }); txt(inv.letter ? 'Size: ' + inv.letter : 'Fit: ' + inv.fit, R - 4, y, { a: 'right', s: 8.5 }); y += 5;
  [['Waist', inv.waist * 2], ['Hip', inv.hip * 2], ['Thigh', inv.thigh * 2], ['Inside leg', inv.length]].forEach(([k, v], i) => { const x = M + 4 + i * 30; txt(k, x, y, { s: 8, c: soft }); txt(C.inch(v) + (i < 3 ? ' round' : ''), x, y + 4.6, { b: 1, s: 9.5 }); });
  y += 15;
  if (!full) {
    txt('How to pay', M, y, { b: 1, s: 10.5 }); y += 5.5;
    const a = inv.account;
    if (a.bank && a.number) { txt(a.number, M, y + 1, { b: 1, s: 14, c: red }); y += 6; txt([a.bank, a.name].filter(Boolean).join(', '), M, y); y += 5.5; }
    if (inv.payLink) { const l = wrap((a.number ? 'Or pay here: ' : 'Pay here: ') + inv.payLink, R - M); l.forEach(t => { txt(t, M, y); y += 4.6; }); }
    txt('Write ' + inv.no + ' as the reference.', M, y, { c: soft }); y += 8;
  } else { txt('Ready by ' + C.longDay(o.readyBy), M, y, { b: 1, s: 10.5 }); y += 8; }
  const terms = String(inv.terms || '').split('\n').filter(Boolean);
  terms.forEach(t => { const l = wrap(t, R - M - 3, 7.6); if (y + l.length * 3.3 > 202) { d.addPage(); y = 14; } txt('•', M, y, { s: 7.6, c: soft }); l.forEach(x => { txt(x, M + 3, y, { s: 7.6, c: soft }); y += 3.3; }); y += 0.9; });
  if (S.whatsapp) txt('Questions? WhatsApp ' + S.whatsapp, M, Math.min(y + 3, 205), { s: 8.5, b: 1 });
  return d;
};

// The tailor's size sheet, on A4, with room to write what was made. It has no buyer name, phone or address.
window.drawTailor = function (o, S) {
  const C = window.Core, inv = o.inv, { jsPDF } = window.jspdf, F = window.INVOICE_FONTS, d = new jsPDF({ unit: 'mm', format: 'a4' });
  [['reg', 'normal', 'LF'], ['bold', 'bold', 'LF'], ['anton', 'normal', 'AN']].forEach(([k, st, fam]) => { d.addFileToVFS(k + '.ttf', F[k]); d.addFont(k + '.ttf', fam, st); });
  const M = 18, R = 192, ink = [36, 20, 18], soft = [110, 92, 84], red = [116, 11, 25], z = C.sizing(o, S.chart) || {};
  const txt = (t, x, y, p = {}) => { d.setFont(p.f || 'LF', p.b ? 'bold' : 'normal'); d.setFontSize(p.s || 12); d.setTextColor(...(p.c || ink)); d.text(String(t).normalize('NFC'), x, y, { align: p.a || 'left' }); };
  d.setProperties({ title: 'Size sheet ' + inv.no, author: S.brand });
  d.setFillColor(...red); d.rect(0, 0, 210, 34, 'F'); txt(S.brand.toUpperCase(), M, 22.5, { f: 'AN', s: 30, c: [240, 232, 213] }); txt('Size sheet', R, 16, { a: 'right', b: 1, s: 14, c: [240, 232, 213] }); txt(inv.no, R, 24, { a: 'right', s: 13, c: [240, 232, 213] });
  let y = 48; if (o.practice) { txt('Practice only. Do not cut.', M, y, { b: 1, c: red }); y += 10; }
  txt('Ready by', M, y, { s: 10, c: soft }); txt('Make', 92, y, { s: 10, c: soft }); y += 7;
  txt(C.longDay(o.readyBy ? C.addDays(o.readyBy, -3) : C.addDays(new Date(), S.makeDays || 14)), M, y, { b: 1, s: 14 });
  inv.items.forEach(i => { txt(i.qty + ' x ' + i.colour, 92, y, { b: 1, s: 14 }); y += 7; });
  txt(String(S.product), 92, y, { s: 11 }); y += 12;
  const size = [z.by === 'chart' && z.letter ? z.letter : 'Custom', z.size && 'nearest waist size ' + z.size].filter(Boolean).join(', '); txt('Size: ' + size + (z.by === 'pair' ? ', ' + String(o.fit || 'Relaxed').toLowerCase() + ' fit' : ''), M, y, { b: 1, s: 13 }); y += 9;
  d.setDrawColor(...red); d.setLineWidth(0.6); d.line(M, y, R, y); y += 7; txt('Finished size, inches', M, y, { s: 10, c: soft }); txt('Made', 150, y, { s: 10, c: soft }); y += 4; d.setLineWidth(0.2); d.setDrawColor(180, 165, 150);
  for (const [k, v, how] of [['Waist', z.waist, 'all the way round'], ['Hip', z.hip, 'all the way round, widest part'], ['Thigh', z.thigh, 'all the way round, below the crotch'], ['Hem', z.hem, 'all the way round'], ['Inside leg', z.length, 'crotch to hem']]) { d.line(M, y, R, y); y += 10; txt(k, M, y, { s: 14 }); txt(v ? C.inch(v) : '-', 62, y, { b: 1, s: 20, c: red }); txt(how, 84, y, { s: 10, c: soft }); d.rect(150, y - 7, 42, 10); y += 6; }
  d.line(M, y, R, y); y += 11;
  const notes = (z.notes || []).concat(String(S.tailorNotes || '').split('\n')).filter(Boolean); if (notes.length) { txt('Notes', M, y, { b: 1, s: 13 }); y += 7; }
  notes.forEach(n => { d.setFont('LF', 'normal'); d.setFontSize(11.5); d.splitTextToSize(n, R - M - 5).forEach((l, i) => { if (y > 285) { d.addPage(); y = 20; } if (!i) txt('•', M, y, { s: 11.5 }); txt(l, M + 5, y, { s: 11.5 }); y += 5.6; }); y += 1.4; });
  return d;
};
