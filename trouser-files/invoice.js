// The WEXLEY wordmark as outlines, 36 wide and 5.25 high, so it stays sharp at any size. Only the invoice and receipt use it.
const WORDMARK = 'M0.516 0.1715H1.4826L2.6905 3.747L2.3606 5.2464ZM3.9639 0.0143 4.0702 0.68 2.5924 4.4531Q2.5924 4.4531 2.5523 4.5753Q2.5123 4.6975 2.4722 4.8783Q2.4321 5.0591 2.425 5.2464H2.3606L2.1857 4.4686L3.8995 0.0143ZM3.9639 0.0214 5.514 3.7394 5.2323 5.2464 3.5531 1.2302ZM6.776 0.1715 5.4336 4.4531Q5.4336 4.4531 5.3979 4.5803Q5.3622 4.7075 5.3286 4.8898Q5.2951 5.072 5.2995 5.2464H5.2323L5.0684 4.5389L6.315 0.1715ZM6.1792 0.6433Q6.2363 0.4288 6.1434 0.3145Q6.0505 0.2001 5.9076 0.2001H5.8432V0.1287H7.312V0.2001Q7.312 0.2001 7.2834 0.2001Q7.2548 0.2001 7.2548 0.2001Q7.0904 0.2001 6.8975 0.3038Q6.7045 0.4074 6.6259 0.6433ZM1.65 0.6433H0.6861Q0.5975 0.4074 0.4095 0.3038Q0.2216 0.2001 0.0572 0.2001Q0.0572 0.2001 0.0286 0.2001Q0 0.2001 0 0.2001V0.1287H1.9831V0.2001H1.9187Q1.7829 0.2001 1.6793 0.3145Q1.5757 0.4288 1.65 0.6433ZM10.0613 0.1287V5.1317H9.1917V0.1287ZM11.9622 4.8523 12.0779 5.1317H10.0399V4.8523ZM11.6838 2.5298V2.8021H10.0399V2.5298ZM12.02 0.1287V0.4081H10.0399V0.1287ZM12.456 3.7714 12.0993 5.1317H10.7682L11.0255 4.8523Q11.3899 4.8523 11.6525 4.7199Q11.915 4.5875 12.0941 4.3427Q12.2731 4.0979 12.3857 3.7714ZM11.6838 2.7878V3.4042H11.6123V3.3259Q11.6123 3.1048 11.4645 2.9549Q11.3167 2.805 11.0956 2.8021V2.7878ZM11.6838 1.9277V2.5441H11.0956V2.5298Q11.3167 2.5226 11.466 2.3713Q11.6152 2.2199 11.6123 1.9988V1.9277ZM12.02 0.3866V1.132H11.9486V1.0323Q11.9486 0.7566 11.7779 0.5823Q11.6072 0.4081 11.3244 0.4009V0.3866ZM12.02 0V0.2073L11.1481 0.1287Q11.3053 0.1287 11.4804 0.1072Q11.6555 0.0858 11.8056 0.0572Q11.9557 0.0286 12.02 0ZM9.2132 4.61V5.1317H8.6414V5.0603Q8.6414 5.0603 8.6879 5.0603Q8.7343 5.0603 8.7343 5.0603Q8.9201 5.0603 9.0524 4.928Q9.1846 4.7958 9.1917 4.61ZM9.2132 0.6504H9.1917Q9.1888 0.4646 9.0539 0.3323Q8.919 0.2001 8.7343 0.2001Q8.7343 0.2001 8.69 0.2001Q8.6457 0.2001 8.6457 0.2001L8.6414 0.1287H9.2132ZM15.3008 0.1287 18.519 5.1246H17.4843L14.2804 0.1287ZM15.061 4.6171Q14.9967 4.7172 15.0238 4.8208Q15.051 4.9245 15.1341 4.9924Q15.2172 5.0603 15.3112 5.0603Q15.3112 5.0603 15.3576 5.0603Q15.4041 5.0603 15.4041 5.0603V5.1317H13.6862V5.0603H13.7862Q14.015 5.0603 14.2021 4.9316Q14.3893 4.803 14.5095 4.6386ZM15.9806 2.5221 16.2665 2.8034 14.722 5.1275H14.1691ZM17.1598 4.6171 18.2087 4.6457Q18.3202 4.8101 18.514 4.9352Q18.7077 5.0603 18.9302 5.0603H19.0307V5.1317H16.8238V5.0603Q16.8238 5.0603 16.8682 5.0603Q16.9125 5.0603 16.9125 5.0603Q17.0609 5.0603 17.1568 4.9173Q17.2527 4.7744 17.1598 4.6171ZM15.9684 0.1287V0.2001Q15.9684 0.2001 15.9255 0.2001Q15.8826 0.2001 15.8826 0.2001Q15.7868 0.2001 15.7057 0.268Q15.6247 0.3359 15.6 0.4396Q15.5753 0.5432 15.6354 0.6433L14.5978 0.6218Q14.4834 0.4574 14.294 0.3288Q14.1046 0.2001 13.8759 0.2001H13.7759V0.1287ZM18.3452 0.1287 16.6338 2.6624 16.3589 2.3751 17.7881 0.1287ZM18.8312 0.1287V0.2001H18.7312Q18.5096 0.2001 18.3213 0.3288Q18.133 0.4574 18.0122 0.6218L17.4593 0.6433Q17.5236 0.5432 17.4971 0.4396Q17.4707 0.3359 17.3921 0.268Q17.3134 0.2001 17.2134 0.2001Q17.2134 0.2001 17.1705 0.2001Q17.1276 0.2001 17.1276 0.2001L17.1247 0.1287ZM21.7829 0.1287V5.1317H20.9133V0.1287ZM23.6837 4.8523 23.7994 5.1317H21.7614V4.8523ZM24.1776 3.7714 23.8209 5.1317H22.4898L22.7471 4.8523Q23.1114 4.8523 23.374 4.7199Q23.6366 4.5875 23.8156 4.3427Q23.9946 4.0979 24.1072 3.7714ZM20.9347 4.61V5.1317H20.3629V5.0603Q20.3629 5.0603 20.4094 5.0603Q20.4558 5.0603 20.4558 5.0603Q20.6417 5.0603 20.7739 4.928Q20.9061 4.7958 20.9133 4.61ZM20.9347 0.6504H20.9133Q20.9061 0.4646 20.7739 0.3323Q20.6417 0.2001 20.4558 0.2001Q20.4558 0.2001 20.4094 0.2001Q20.3629 0.2001 20.3629 0.2001V0.1287H20.9347ZM21.7614 0.6504V0.1287H22.3332V0.2001Q22.3261 0.2001 22.2832 0.2001Q22.2403 0.2001 22.2403 0.2001Q22.0545 0.2001 21.9223 0.3323Q21.79 0.4646 21.7829 0.6504ZM27.1362 0.1287V5.1317H26.2666V0.1287ZM29.037 4.8523 29.1527 5.1317H27.1147V4.8523ZM28.7586 2.5298V2.8021H27.1147V2.5298ZM29.0949 0.1287V0.4081H27.1147V0.1287ZM29.5309 3.7714 29.1742 5.1317H27.8431L28.1004 4.8523Q28.4647 4.8523 28.7273 4.7199Q28.9899 4.5875 29.1689 4.3427Q29.3479 4.0979 29.4605 3.7714ZM28.7586 2.7878V3.4042H28.6871V3.3259Q28.6871 3.1048 28.5393 2.9549Q28.3916 2.805 28.1705 2.8021V2.7878ZM28.7586 1.9277V2.5441H28.1705V2.5298Q28.3916 2.5226 28.5408 2.3713Q28.69 2.2199 28.6871 1.9988V1.9277ZM29.0949 0.3866V1.132H29.0234V1.0323Q29.0234 0.7566 28.8527 0.5823Q28.682 0.4081 28.3992 0.4009V0.3866ZM29.0949 0V0.2073L28.2229 0.1287Q28.3802 0.1287 28.5553 0.1072Q28.7304 0.0858 28.8805 0.0572Q29.0306 0.0286 29.0949 0ZM26.288 4.61V5.1317H25.7162V5.0603Q25.7162 5.0603 25.7627 5.0603Q25.8092 5.0603 25.8092 5.0603Q25.995 5.0603 26.1272 4.928Q26.2594 4.7958 26.2666 4.61ZM26.288 0.6504H26.2666Q26.2637 0.4646 26.1287 0.3323Q25.9938 0.2001 25.8092 0.2001Q25.8092 0.2001 25.7648 0.2001Q25.7205 0.2001 25.7205 0.2001L25.7162 0.1287H26.288ZM32.272 0.1358 33.7134 2.7793 32.9374 2.9282 31.2523 0.1358ZM33.7729 2.8303V5.1317H32.9033V2.8303ZM34.9642 0.1358H35.4811L33.7056 2.9746L33.3788 2.9018ZM34.6711 0.6433Q34.7325 0.5432 34.7042 0.4396Q34.6758 0.3359 34.5977 0.268Q34.5197 0.2001 34.4203 0.2001Q34.4203 0.2001 34.3778 0.2001Q34.3352 0.2001 34.3352 0.2001V0.1287H36V0.2001H35.8999Q35.6784 0.2001 35.4839 0.3288Q35.2895 0.4574 35.1781 0.6218ZM32.5494 0.6433 31.5411 0.6218Q31.441 0.4574 31.2481 0.3288Q31.0551 0.2001 30.8264 0.2001H30.7263V0.1287H32.8896V0.2001Q32.8896 0.2001 32.8446 0.2001Q32.7996 0.2001 32.7996 0.2001Q32.6409 0.2001 32.558 0.3466Q32.475 0.4932 32.5494 0.6433ZM32.9205 4.61V5.1317H32.353V5.0603Q32.353 5.0603 32.3959 5.0603Q32.4388 5.0603 32.4459 5.0603Q32.6317 5.0603 32.764 4.928Q32.8962 4.7958 32.9033 4.61ZM33.7515 4.61H33.7729Q33.7729 4.7958 33.9087 4.928Q34.0445 5.0603 34.2304 5.0603Q34.2304 5.0603 34.2733 5.0603Q34.3161 5.0603 34.3161 5.0603V5.1317H33.7515Z';
function drawWordmark(d, x, y, w, colour) {
  const k = w / 36, X = v => x + v * k, Y = v => y + v * k; let cx = 0, cy = 0;
  for (const [, op, nums] of WORDMARK.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const n = (nums.match(/[\d.]+/g) || []).map(Number);
    if (op === 'Z') d.close();
    else if (op === 'H') { cx = n[0]; d.lineTo(X(cx), Y(cy)); }
    else if (op === 'V') { cy = n[0]; d.lineTo(X(cx), Y(cy)); }
    else if (op === 'Q') { const [a, b, ex, ey] = n; d.curveTo(X((cx + 2 * a) / 3), Y((cy + 2 * b) / 3), X((ex + 2 * a) / 3), Y((ey + 2 * b) / 3), X(ex), Y(ey)); cx = ex; cy = ey; }
    else for (let i = 0; i < n.length; i += 2) { cx = n[i]; cy = n[i + 1]; d[op === 'M' && !i ? 'moveTo' : 'lineTo'](X(cx), Y(cy)); }
  }
  d.setFillColor(...colour); d.setDrawColor(...colour); d.setLineWidth(0.14 * k); d.setLineJoin('round'); d.fillStroke(); d.setLineJoin('miter');
}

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
  if (S.brand.trim().toLowerCase() === 'wexley') drawWordmark(d, M, 11, 55, cream); // another brand name typed in Setup is written as text
  else txt(S.brand.toUpperCase(), M, 19.5, { f: 'AN', s: 26, c: cream });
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
  // Terms that mention a refund print in very small text at the foot of the page, in the same words. The rest stay where they were.
  const terms = String(inv.terms || '').split('\n').filter(t => t.trim()), small = t => /refund|money back/i.test(t);
  terms.filter(t => !small(t)).forEach(t => { const l = wrap(t, R - M - 3, 7.6); if (y + l.length * 3.3 > 202) { d.addPage(); y = 14; } txt('•', M, y, { s: 7.6, c: soft }); l.forEach(x => { txt(x, M + 3, y, { s: 7.6, c: soft }); y += 3.3; }); y += 0.9; });
  const foot = terms.filter(small).flatMap(t => wrap(t, R - M, 6)), top = 204 - foot.length * 2.6;
  if (S.whatsapp) y += 3;
  if (foot.length && y > top - 2) { d.addPage(); y = 14; }
  if (S.whatsapp) txt('Questions? WhatsApp ' + S.whatsapp, M, Math.min(y, 205), { s: 8.5, b: 1 });
  foot.forEach((t, n) => txt(t, M, top + (n + 1) * 2.6, { s: 6, c: soft }));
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
