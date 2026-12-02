/* Anonymous visit counting and the admin overview (functions/_lib/stats.js): node --test tests/stats.test.mjs
   D1 mocked on node:sqlite. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { makeD1 } from './lib/d1mock.mjs';
import { endpoint, handlers as H } from '../functions/_lib/api.js';
import { ping, adminStats, cleanPath, errReport, cleanErr } from '../functions/_lib/stats.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://nordap.eu';
const ROUTES = { '/api/ping': { POST: ping }, '/api/err': { POST: errReport }, '/api/me/export': { GET: H.meExport }, '/api/me/delete': { POST: H.meDelete }, '/api/admin/stats': { GET: adminStats }, '/api/auth/signup': { POST: H.pwSignup }, '/api/me': { GET: H.meGet } };
const SAFARI = 'Mozilla/5.0 (Macintosh) Safari/605';
function world(env) {
  const clock = { t: Date.UTC(2026, 10, 21, 12, 0, 0) };
  const E = Object.assign({ DB: makeD1(join(ROOT, 'migrations')) }, env || {});
  const deps = { now: () => clock.t, random: () => 0.99 };
  function browser(ip, ua) {
    const jar = {};
    async function call(method, path, body) {
      const url = new URL(path, ORIGIN), h = new Headers({ 'user-agent': ua || SAFARI, 'cf-connecting-ip': ip || '203.0.113.7' });
      if (method !== 'GET') h.set('origin', ORIGIN); if (body !== undefined) h.set('content-type', 'application/json');
      const ck = Object.entries(jar).map(([k, v]) => k + '=' + v).join('; '); if (ck) h.set('cookie', ck);
      const res = await endpoint(ROUTES[url.pathname], deps)({ request: new Request(url, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env: E, waitUntil: () => {} });
      for (const line of res.headers.getSetCookie()) { const [kv] = line.split(';'); const i = kv.indexOf('='); const k = kv.slice(0, i), v = kv.slice(i + 1); if (/Max-Age=0/.test(line) || !v) delete jar[k]; else jar[k] = v; }
      const txt = await res.text(); return { status: res.status, body: txt ? JSON.parse(txt) : null };
    }
    return { call };
  }
  return { clock, env: E, browser };
}

test('paths are counted without query, hash or .html', () => {
  assert.equal(cleanPath('/flows.html?x=1#app'), '/flows'); assert.equal(cleanPath('/index.html'), '/'); assert.equal(cleanPath('workspace.html'), '/workspace'); assert.equal(cleanPath(''), '/');
});

test('visits: one visitor per day however many pages; bots not counted; no IP stored; the owner sees the numbers, others get 403 with their id', async () => {
  const w = world();
  const a = w.browser('198.51.100.1'), b = w.browser('198.51.100.2'), bot = w.browser('198.51.100.3', 'Googlebot/2.1');
  assert.equal((await a.call('POST', '/api/ping', { p: '/index.html', v: 1 })).status, 204);
  await a.call('POST', '/api/ping', { p: '/flows.html', v: 1 }); await a.call('POST', '/api/ping', { p: '/flows.html', v: 0 });
  await b.call('POST', '/api/ping', { p: '/flows.html', v: 1 }); await bot.call('POST', '/api/ping', { p: '/', v: 1 });
  const raw = w.env.DB.raw;
  assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM stat_day').get().n, 2, 'two visitors, the bot left out');
  assert.equal(raw.prepare("SELECT views FROM stat_page WHERE path = '/flows'").get().views, 2);
  const dump = JSON.stringify(raw.prepare('SELECT * FROM stat_day').all()) + JSON.stringify(raw.prepare('SELECT * FROM stat_live').all());
  assert.ok(!dump.includes('198.51.100'), 'no IP address stored');

  const me = w.browser('203.0.113.9');
  assert.equal((await me.call('GET', '/api/admin/stats')).status, 401, 'signed out');
  const su = await me.call('POST', '/api/auth/signup', { email: 'owner@example.com', password: 'correct horse', name: 'Daniel' });
  assert.equal(su.status, 200, JSON.stringify(su.body));
  const no = await me.call('GET', '/api/admin/stats');
  assert.equal(no.status, 403); const id = su.body.user.id; assert.ok(no.body.message.includes(id), 'the message names the account id');
  assert.equal((await me.call('GET', '/api/me')).body.user.admin, false);
  /* an unverified e-mail never makes an admin */
  w.env.ADMIN_EMAILS = 'owner@example.com'; assert.equal((await me.call('GET', '/api/admin/stats')).status, 403);
  w.env.ADMIN_USER_IDS = 'someone-else, ' + id;
  assert.equal((await me.call('GET', '/api/me')).body.user.admin, true);
  const s = await me.call('GET', '/api/admin/stats');
  assert.equal(s.status, 200); assert.equal(s.body.online, 2); assert.equal(s.body.today.visitors, 2); assert.equal(s.body.today.views, 3);
  assert.equal(s.body.days.length, 14); assert.equal(s.body.members.total, 1); assert.equal(s.body.pages.today[0].path, '/flows');
  w.clock.t += 5 * 60000; assert.equal((await me.call('GET', '/api/admin/stats')).body.online, 0, 'nobody online after 5 minutes without a heartbeat');
  w.clock.t += 86400000; await a.call('POST', '/api/ping', { p: '/', v: 1 });
  const d2 = (await me.call('GET', '/api/admin/stats')).body; assert.equal(d2.today.visitors, 1); assert.equal(d2.week.visitors, 3, 'a new day, a new count');
});

test('error reports: counted per distinct error, cleaned of e-mail addresses and query strings, no IP kept, only the owner sees them', async () => {
  assert.equal(cleanErr('Failed for bob@example.com at https://nordap.eu/x.js?token=abc#y  now'), 'Failed for [e-mail] at https://nordap.eu/x.js now');
  assert.equal(cleanErr('a'.repeat(500)).length, 240);
  const w = world({ ADMIN_EMAILS: 'owner@example.com' });
  const a = w.browser('198.51.100.1'), b = w.browser('198.51.100.2', 'Mozilla/5.0 (iPhone) Version/19.0 Mobile Safari/605'), bot = w.browser('198.51.100.3', 'Googlebot/2.1');
  const E1 = { p: '/flows.html?x=1', m: "Cannot read properties of undefined (reading 'steps')", s: '/flows.js:120:14', k: 'error' };
  assert.equal((await a.call('POST', '/api/err', E1)).status, 204);
  assert.equal((await b.call('POST', '/api/err', E1)).status, 204);
  assert.equal((await a.call('POST', '/api/err', { p: '/a320-3d.html', m: 'Failed to load /models/a320-shell.bin', s: 'SCRIPT', k: 'load' })).status, 204);
  assert.equal((await bot.call('POST', '/api/err', E1)).status, 204);
  assert.equal((await a.call('POST', '/api/err', { p: '/x', m: '' })).status, 204);
  const o = w.browser('198.51.100.9');
  const su = await o.call('POST', '/api/auth/signup', { email: 'owner@example.com', password: 'correct horse battery 9' }); assert.equal(su.status, 200);
  /* the owner's e-mail is not verified yet: no access */
  assert.equal((await o.call('GET', '/api/admin/stats')).status, 403);
  await w.env.DB.prepare('UPDATE users SET email_verified_at = 1 WHERE email = ?1').bind('owner@example.com').run();
  const st = await o.call('GET', '/api/admin/stats'); assert.equal(st.status, 200);
  assert.equal(st.body.errors.today, 3); assert.equal(st.body.errors.week, 3); assert.equal(st.body.errors.list.length, 2);
  const f = st.body.errors.list.find(x => x.path === '/flows'); assert.equal(f.n, 2); assert.equal(f.src, '/flows.js:120:14'); assert.equal(f.kind, 'error'); assert.match(f.browser, /Safari/);
  const all = JSON.stringify((await w.env.DB.prepare('SELECT * FROM stat_err').all()).results);
  assert.ok(!/198\.51\.100/.test(all), 'no IP address in the error table');
});

test('a new account records the version of the terms it accepted; export shows it; deleting the account removes it', async () => {
  const w = world();
  const u = w.browser('198.51.100.20');
  const su = await u.call('POST', '/api/auth/signup', { email: 'pilot@example.com', password: 'correct horse battery 9' }); assert.equal(su.status, 200);
  const rows = (await w.env.DB.prepare('SELECT user_id, version, at FROM terms_accept').all()).results;
  assert.equal(rows.length, 1); assert.equal(rows[0].user_id, su.body.user.id); assert.match(rows[0].version, /^\d{4}-\d\d-\d\d$/);
  const ex = await u.call('GET', '/api/me/export'); assert.equal(ex.status, 200); assert.equal(ex.body.termsAccepted.length, 1); assert.equal(ex.body.termsAccepted[0].version, rows[0].version);
  const del = await u.call('POST', '/api/me/delete', { confirm: 'delete' }); assert.equal(del.status, 200);
  assert.equal((await w.env.DB.prepare('SELECT COUNT(*) AS n FROM terms_accept').first()).n, 0);
});
