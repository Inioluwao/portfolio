// Connects the order book to its saved data on this site, and saves files to the device.
// Pages open on other devices are picked up every 30 seconds and when this one comes back into view.
(() => {
  const url = document.body.dataset.base + '/data', listeners = new Set();
  let docs = null, tag = '', busy = 0, writes = 0;
  const freeze = v => { if (v && typeof v === 'object') { Object.freeze(v); Object.values(v).forEach(freeze); } return v; };
  const fail = code => Object.assign(new Error(code), { code });
  const signedOut = () => { setTimeout(() => location.reload(), 1500); return fail('revoked'); }; // the reload shows the sign-in page
  const metadata = { fromCache: false, hasPendingWrites: false };
  const tell = () => { if (docs) listeners.forEach(f => f()); };

  async function read() {
    const before = writes; let r;
    try { r = await fetch(url, { headers: tag ? { 'If-None-Match': tag } : {}, cache: 'no-store', credentials: 'same-origin' }); } catch { return; }
    if (r.status === 401) { signedOut(); return; }
    if (r.status !== 200) return;
    const v = await r.json(), t = r.headers.get('ETag') || '';
    if (busy || writes !== before) return; // something was saved meanwhile, so this answer may be old
    docs = freeze(v.docs); tag = t; tell();
  }
  async function write(how, path, data) {
    busy++; writes++;
    try {
      let r; try { r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ how, path, data }), credentials: 'same-origin' }); } catch { throw fail('unavailable'); }
      if (r.status === 401) throw signedOut();
      if (!r.ok) throw fail(r.status >= 500 ? 'unavailable' : 'invalid_argument');
    } finally { busy--; if (!busy) setTimeout(() => { if (!busy) read(); }, 50); }
  }
  const doc = path => ({
    id: path.split('/').pop(), set: d => write('set', path, d), update: d => write('update', path, d), delete: () => write('delete', path),
    onSnapshot(next) { const f = () => next({ id: path, exists: path in docs, data: () => docs[path], metadata }); listeners.add(f); if (docs) f(); return () => listeners.delete(f); },
  });
  const collection = name => ({
    limit() { return this; }, doc: id => doc(name + '/' + id),
    onSnapshot(next) { const f = () => { const list = Object.keys(docs).filter(k => k.startsWith(name + '/')).map(k => ({ id: k.split('/')[1], exists: true, data: () => docs[k], metadata })); next({ docs: list, size: list.length, empty: !list.length, metadata }); }; listeners.add(f); if (docs) f(); return () => listeners.delete(f); },
  });
  const save = async ({ filename, data }) => {
    const a = document.createElement('a'), href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: 'text/csv' }));
    a.href = href; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(href), 60000);
  };
  self.orderStore = { db: { doc, collection }, downloads: { save } };
  read();
  setInterval(() => { if (!document.hidden) read(); }, 30000);
  addEventListener('visibilitychange', () => { if (!document.hidden) read(); });
  addEventListener('online', read);
})();
