// Works out a buyer's size from two photos, by marking points on them. The photos are opened in this browser only:
// nothing here sends or saves them, and closing the tool lets go of them. Only the finished numbers are handed back.
window.photoSizer = function ({ h, btn, height, usual, done, close }) {
  const C = window.Core;
  const POINTS = {
    front: [['top', 'Top of the sheet or note', 'The top corner, on the edge nearest the person'], ['bottom', 'Bottom of the sheet or note', 'The bottom corner of that same edge'], ['head', 'Top of the head', 'The scalp, not the hair or a cap'], ['floor', 'Heels', 'Where the heels touch the floor'],
      ['waistA', 'Waist, left edge', 'Level with the belly button'], ['waistB', 'Waist, right edge', 'Same height as the left edge'], ['hipA', 'Hips, left edge', 'The widest part, without the hand'], ['hipB', 'Hips, right edge', 'Same height as the left edge'], ['crotch', 'Crotch', 'Where the legs meet']],
    side: [['top', 'Top of the sheet or note', 'The top corner, on the edge nearest the person'], ['bottom', 'Bottom of the sheet or note', 'The bottom corner of that same edge'], ['head', 'Top of the head', 'The scalp, not the hair or a cap'], ['floor', 'Heels', 'Where the heels touch the floor'],
      ['waistA', 'Waist, front', 'Level with the belly button'], ['waistB', 'Waist, back', 'Same height as the front'], ['hipA', 'Hips, front', 'Level with the widest part of the bottom'], ['hipB', 'Hips, back', 'Same height as the front']],
  };
  const st = { height: height || '', sheet: 'a4', distance: 3, img: {}, url: {}, pts: { front: {}, side: {} }, at: { front: 0, side: 0 } };
  const box = h('div', { className: 'photo' });
  const f = (label, ctl) => h('label', {}, label, ctl);
  const drop = () => { for (const k in st.url) URL.revokeObjectURL(st.url[k]); st.img = {}; st.url = {}; };

  function start() {
    const say = h('p', { className: 'warn', role: 'alert', hidden: true });
    const pick = (view, label) => {
      const ok = h('span', { className: 'small' }, st.img[view] ? 'Added' : '');
      const inp = h('input', { type: 'file', accept: 'image/*', id: 'ph-' + view, onchange: () => {
        const file = inp.files[0]; if (!file) return;
        const url = URL.createObjectURL(file), img = new Image();
        img.onload = () => { if (st.url[view]) URL.revokeObjectURL(st.url[view]); st.img[view] = img; st.url[view] = url; st.pts[view] = {}; st.at[view] = 0; ok.textContent = 'Added'; say.hidden = true; go.disabled = !(st.img.front && st.img.side); };
        img.onerror = () => { URL.revokeObjectURL(url); say.textContent = 'That file didn\u2019t open as a picture. Save the photo from WhatsApp first, then choose it.'; say.hidden = false; };
        img.src = url;
      } });
      return h('div', {}, f(label, inp), ok);
    };
    const ht = h('input', { id: 'ph-height', value: st.height, placeholder: "5'10 or 178 cm", oninput: () => { st.height = ht.value; } });
    const sheet = h('select', { id: 'ph-sheet', onchange: () => { st.sheet = sheet.value; } }, Object.keys(C.SHEETS).map(k => h('option', { value: k, selected: st.sheet === k }, C.SHEETS[k].name)));
    const dist = h('input', { id: 'ph-dist', inputMode: 'decimal', value: st.distance, oninput: () => { st.distance = C.num(dist.value) || 3; } });
    const go = btn('Mark the front photo', () => {
      if (!C.heightIn(st.height)) { say.textContent = 'Add their height first. It is the second check on the scale.'; say.hidden = false; ht.focus(); return; }
      mark('front');
    }, 'main', { disabled: !(st.img.front && st.img.side) });
    box.replaceChildren(h('h2', {}, 'Size from photos'),
      h('p', {}, 'You mark points on two photos and I work out the waist, hips and leg. The photos stay on this device. They are never uploaded or saved here.'),
      h('div', { className: 'grid' }, pick('front', 'Front photo'), pick('side', 'Side photo'), f('Their height', ht), f('On the wall beside them', sheet), f('Phone distance, metres', dist)),
      say, h('div', { className: 'acts' }, go, btn('Close', leave)));
  }

  function mark(view) {
    const img = st.img[view], P = POINTS[view], pts = st.pts[view], W = img.naturalWidth, H = img.naturalHeight;
    // Big phone photos are drawn at 2000 px or less: fine enough to mark, light enough for an old phone.
    const k = Math.min(1, 2000 / Math.max(W, H)), cw = Math.round(W * k), ch = Math.round(H * k);
    const cv = h('canvas', { width: cw, height: ch, tabIndex: 0, id: 'ph-canvas' }), zoom = h('canvas', { width: 280, height: 280, className: 'zoom', id: 'ph-zoom', 'aria-hidden': 'true' });
    const say = h('p', { id: 'ph-say', role: 'status' }), list = h('ol', { className: 'pts' });
    const next = btn(view === 'front' ? 'Mark the side photo' : 'Work out the size', () => { if (view === 'front') mark('side'); else result(); }, 'main', { id: 'ph-next' });
    let i = st.at[view];
    const draw = () => {
      const g = cv.getContext('2d'), u = cw / 400; g.drawImage(img, 0, 0, cw, ch);
      for (const [a, b] of [['top', 'bottom'], ['waistA', 'waistB'], ['hipA', 'hipB']]) if (pts[a] && pts[b]) for (const [c, w] of [['#fff', 3], ['#a3182c', 1.5]]) { g.beginPath(); g.moveTo(pts[a].x, pts[a].y); g.lineTo(pts[b].x, pts[b].y); g.strokeStyle = c; g.lineWidth = w * u; g.stroke(); }
      P.forEach(([key], n) => { const p = pts[key]; if (!p) return; g.beginPath(); g.arc(p.x, p.y, (n === i ? 5 : 3) * u, 0, 7); g.fillStyle = n === i ? '#ffd23f' : '#a3182c'; g.fill(); g.lineWidth = 1.2 * u; g.strokeStyle = '#fff'; g.stroke(); });
      const z = zoom.getContext('2d'), c = pts[P[i][0]] || { x: cw / 2, y: ch / 2 }, r = cw / 14; z.fillStyle = '#222'; z.fillRect(0, 0, 280, 280);
      z.drawImage(img, (c.x - r) / k, (c.y - r) / k, 2 * r / k, 2 * r / k, 0, 0, 280, 280);
      for (const [col, w] of [['#fff', 3], ['#a3182c', 1]]) { z.strokeStyle = col; z.lineWidth = w; z.beginPath(); z.moveTo(140, 0); z.lineTo(140, 280); z.moveTo(0, 140); z.lineTo(280, 140); z.stroke(); }
      say.replaceChildren(h('b', {}, (i + 1) + ' of ' + P.length + '. ' + P[i][1]), h('br'), P[i][2] + '.');
      cv.setAttribute('aria-label', 'The ' + view + ' photo. Arrow keys move the point for: ' + P[i][1]);
      list.replaceChildren(...P.map(([key, name], n) => h('li', {}, btn((pts[key] ? '✓ ' : '') + name, () => { i = st.at[view] = n; draw(); }, '', { 'aria-pressed': String(n === i) }))));
      next.disabled = P.some(([key]) => !pts[key]);
    };
    const put = (x, y) => { pts[P[i][0]] = { x: Math.max(0, Math.min(cw, x)), y: Math.max(0, Math.min(ch, y)) }; draw(); };
    const move = (dx, dy) => { const p = pts[P[i][0]] || { x: cw / 2, y: ch / 2 }; put(p.x + dx, p.y + dy); };
    const step = n => { i = st.at[view] = Math.max(0, Math.min(P.length - 1, i + n)); draw(); };
    const where = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cw / r.width, (e.clientY - r.top) * ch / r.height]; };
    let down = false;
    cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); put(...where(e)); });
    cv.addEventListener('pointermove', e => { if (down) put(...where(e)); });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { down = false; });
    const px = cw / 400;
    cv.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], m = (e.shiftKey ? 10 : 1) * px; if (d) { e.preventDefault(); move(d[0] * m, d[1] * m); } else if (e.key === 'Enter') { e.preventDefault(); step(1); } });
    box.replaceChildren(h('h2', {}, view === 'front' ? 'Front photo' : 'Side photo'), say,
      h('div', { className: 'mark' }, cv, h('div', { className: 'side' }, zoom,
        h('div', { className: 'nudge' }, [['←', 'left', -1, 0], ['↑', 'up', 0, -1], ['↓', 'down', 0, 1], ['→', 'right', 1, 0]].map(([t, n, x, y]) => btn(t, () => move(x * px, y * px), '', { 'aria-label': 'Move the point ' + n }))),
        h('div', { className: 'acts' }, btn('Next point', () => step(1), '', { id: 'ph-step' })))),
      h('details', {}, h('summary', {}, 'All the points'), list),
      h('div', { className: 'acts' }, next, btn('Back', view === 'front' ? start : () => mark('front'))));
    draw(); cv.focus({ preventScroll: true });
  }

  function result() {
    const r = C.fromPhotos(st.pts.front, st.pts.side, { distance: st.distance * 100, sheet: st.sheet, height: st.height });
    if (!r) { mark('front'); return; }
    box.replaceChildren(h('h2', {}, 'What the photos say'),
      h('p', {}, h('b', {}, 'Waist ' + C.inch(r.waist) + ', hips ' + C.inch(r.hip) + (r.leg ? ', inside leg ' + C.inch(r.leg) : '') + '.'), ' Body size in inches, all the way round.'),
      r.problems.map(p => h('p', { className: 'warn' }, p)),
      h('p', {}, 'Expect these to be out by 1 to 2 inches, and sometimes by more than 3. So the string sets the size, and the photos catch a string mistake. Never cut from photos alone.'),
      h('div', { className: 'acts' }, done && btn('Keep these numbers', () => { drop(); done({ photoWaist: r.waist, photoHip: r.hip, photoLeg: r.leg || '', height: st.height }); }, 'main'), btn('Change the points', () => mark('front')), btn('Close', leave)));
  }
  const leave = () => { drop(); close(); };
  box.drop = drop; start(); return box;
};
