// The trouser order book: its page, its password check and its saved data.
// Three settings live in Vercel (Settings > Environment Variables), never in this repository:
//   ORDER_PATH      the hidden part of the address, at least 16 letters and numbers
//   ORDER_PASSWORD  the password, at least 12 characters
//   DATABASE_URL    added by Vercel when the Neon database is connected
const crypto = require('crypto');
const { Pool } = require('pg');
const { bookPage, signInPage, setupPage } = require('./_trousers/pages');

const DAYS = 30, TRIES = 5, ALL_TRIES = 40, WAIT_MIN = 15, MAX_BYTES = 256 * 1024;
const COOKIE = '__Secure-orders';
const env = k => (process.env[k] || '').trim();
const dbUrl = () => env('DATABASE_URL') || env('POSTGRES_URL');
const sha = t => crypto.createHash('sha256').update(String(t)).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
// Changing the password or the database signs everyone out.
const secret = () => sha('orders|' + env('ORDER_PASSWORD') + '|' + dbUrl());
const sign = t => crypto.createHmac('sha256', secret()).update(t).digest('base64url');

/* ---------- database ---------- */
let pool, ready;
async function db() {
  if (!pool) { pool = new Pool({ connectionString: dbUrl(), max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10000 }); pool.on('error', () => {}); }
  ready = ready || pool.query(`BEGIN; SELECT pg_advisory_xact_lock(7312027);
    CREATE TABLE IF NOT EXISTS trouser_docs (path text PRIMARY KEY, data jsonb NOT NULL, version int NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS trouser_tries (id bigserial PRIMARY KEY, who text NOT NULL, at timestamptz NOT NULL DEFAULT now()); COMMIT;`);
  try { await ready; } catch (e) { ready = null; throw e; }
  return pool;
}
const PATH = /^(orders\/[A-Za-z0-9_-]{1,40}|settings\/main)$/;
const plain = v => v && typeof v === 'object' && !Array.isArray(v);
// Same rule as the page: objects merge, everything else replaces.
const merge = (a, b) => { const o = Object.assign({}, a); for (const k of Object.keys(b)) if (k !== '__proto__') o[k] = plain(b[k]) && plain(o[k]) ? merge(o[k], b[k]) : b[k]; return o; };

/* ---------- replies ---------- */
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src 'self'; img-src 'self' data: blob:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
function send(res, status, body, type, headers) {
  res.statusCode = status;
  const h = Object.assign({ 'Content-Type': type || 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'same-origin', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': CSP }, headers);
  for (const k in h) res.setHeader(k, h[k]);
  res.end(body);
}
const json = (res, status, v, headers) => send(res, status, JSON.stringify(v), 'application/json; charset=utf-8', headers);
const notFound = res => send(res, 404, 'The page could not be found', 'text/plain; charset=utf-8');

function signedIn(req) {
  const m = String(req.headers.cookie || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)')); if (!m) return false;
  const [until, tag] = m[1].split('.'); return !!tag && same(tag, sign(until)) && Number(until) > Date.now();
}
const cookie = (base, value, age) => `${COOKIE}=${value}; Path=${base}; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const fromHere = req => { const o = req.headers.origin; if (!o) return true; try { return new URL(o).host === (req.headers['x-forwarded-host'] || req.headers.host); } catch { return false; } };

async function signIn(req, res, base) {
  if (!fromHere(req)) return notFound(res);
  let body = {}; try { body = req.body || {}; } catch { /* unreadable form */ }
  const given = typeof body.password === 'string' ? body.password.trim() : '';
  // Vercel sets this header itself, so a visitor can't fake it. Only a scrambled form is kept.
  const who = crypto.createHmac('sha256', secret()).update(String(req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || req.socket?.remoteAddress || '')).digest('hex').slice(0, 32);
  const p = await db();
  // The try is written down before the password is checked, so many tries at once can't slip past the limit.
  const { rows: [me] } = await p.query('INSERT INTO trouser_tries (who) VALUES ($1) RETURNING id', [who]);
  await p.query("DELETE FROM trouser_tries WHERE at < now() - interval '1 day'");
  const { rows: [n] } = await p.query("SELECT count(*) FILTER (WHERE who = $1)::int AS mine, count(*)::int AS everyone FROM trouser_tries WHERE at > now() - make_interval(mins => $2) AND id <= $3", [who, WAIT_MIN, me.id]);
  if (n.mine > TRIES || n.everyone > ALL_TRIES) {
    await p.query('DELETE FROM trouser_tries WHERE id = $1', [me.id]); // waiting is enough: a try during the wait doesn't restart it
    return send(res, 429, signInPage(base, `Too many wrong tries. Wait ${WAIT_MIN} minutes, then try again.`), null, { 'Retry-After': String(WAIT_MIN * 60) });
  }
  if (!given || !same(given, env('ORDER_PASSWORD'))) return send(res, 401, signInPage(base, "That password isn't right."));
  await p.query('DELETE FROM trouser_tries WHERE who = $1', [who]);
  const until = String(Date.now() + DAYS * 864e5);
  send(res, 303, '', null, { Location: base, 'Set-Cookie': cookie(base, until + '.' + sign(until), DAYS * 86400) });
}

async function readAll(req, res) {
  const { rows } = await (await db()).query('SELECT path, data, version, updated_at FROM trouser_docs ORDER BY path');
  const tag = '"' + sha(rows.map(r => r.path + r.version + r.updated_at.toISOString()).join()).toString('base64url').slice(0, 24) + '"';
  if (req.headers['if-none-match'] === tag) return send(res, 304, '', null, { ETag: tag });
  json(res, 200, { docs: Object.fromEntries(rows.map(r => [r.path, r.data])) }, { ETag: tag });
}
async function writeOne(req, res) {
  if (!fromHere(req) || !/^application\/json/.test(req.headers['content-type'] || '')) return notFound(res);
  let b; try { b = req.body; } catch { b = null; }
  if (!plain(b) || !PATH.test(b.path) || !['set', 'update', 'delete'].includes(b.how) || (b.how !== 'delete' && !plain(b.data))) return json(res, 400, { error: 'invalid_argument' });
  const p = await db();
  if (b.how === 'delete') { await p.query('DELETE FROM trouser_docs WHERE path = $1', [b.path]); return json(res, 200, { ok: true }); }
  const c = await p.connect();
  try {
    await c.query('BEGIN');
    let data = b.data;
    if (b.how === 'update') {
      const { rows } = await c.query('SELECT data FROM trouser_docs WHERE path = $1 FOR UPDATE', [b.path]);
      if (!rows.length) { await c.query('ROLLBACK'); return json(res, 400, { error: 'invalid_argument' }); }
      data = merge(rows[0].data, b.data);
    }
    const text = JSON.stringify(data);
    if (Buffer.byteLength(text) > MAX_BYTES) { await c.query('ROLLBACK'); return json(res, 413, { error: 'invalid_argument' }); }
    await c.query('INSERT INTO trouser_docs (path, data) VALUES ($1, $2::jsonb) ON CONFLICT (path) DO UPDATE SET data = EXCLUDED.data, version = trouser_docs.version + 1, updated_at = now()', [b.path, text]);
    await c.query('COMMIT');
    json(res, 200, { ok: true });
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}

module.exports = async (req, res) => {
  const { key, action = '' } = req.query || {}, path = env('ORDER_PATH');
  if (!/^[A-Za-z0-9_-]{16,}$/.test(path) || typeof key !== 'string' || typeof action !== 'string' || !same(key, path)) return notFound(res);
  const base = '/' + path + '/trousers', get = req.method === 'GET' || req.method === 'HEAD', post = req.method === 'POST';
  const missing = [env('ORDER_PASSWORD').length < 12 ? 'ORDER_PASSWORD, with at least 12 characters' : env('ORDER_PASSWORD').includes(path) && 'an ORDER_PASSWORD that is different from ORDER_PATH', !dbUrl() && 'the database'].filter(Boolean);
  if (missing.length) return get && !action ? send(res, 503, setupPage(missing)) : json(res, 503, { error: 'unavailable' });
  try {
    if (action === 'login') return post ? await signIn(req, res, base) : send(res, 303, '', null, { Location: base });
    const ok = signedIn(req);
    if (!action) return get ? send(res, 200, ok ? bookPage(base) : signInPage(base, '')) : notFound(res);
    if (action === 'data') {
      if (!ok) return json(res, 401, { error: 'signed_out' });
      if (get) return await readAll(req, res);
      if (post) return await writeOne(req, res);
    }
    if (action === 'logout' && post && fromHere(req)) return send(res, 303, '', null, { Location: base, 'Set-Cookie': cookie(base, '', 0) });
    return notFound(res);
  } catch (e) {
    console.error('orders', e.code || '', e.message); // no buyer details in the logs
    return action === 'login' ? send(res, 503, signInPage(base, "The order book can't reach its database. Try again in a minute.")) : json(res, 503, { error: 'unavailable' });
  }
};
