/* NORDAP – accounts and sync for Cloudflare Pages Functions (D1 binding: DB).

   Endpoints (each file in functions/api/… re-exports one handler from here):
     POST   /api/auth/register/options   new account (no session) or add a passkey (signed in)
     POST   /api/auth/register/verify    -> creates the account / passkey; new accounts get a one-time recovery code
     POST   /api/auth/login/options      discoverable passkey sign-in (no user name needed)
     POST   /api/auth/login/verify       -> session cookie
     POST   /api/auth/recovery           { code } -> session cookie and a NEW recovery code (the old one is used up)
     POST   /api/auth/logout
     GET    /api/me                      account, passkeys, synced namespaces ({ ok:true, user:null } when signed out)
     PATCH  /api/me                      { name }
     DELETE /api/me                      { confirm:'delete' } deletes the account and all its data
     GET    /api/me/export               everything the server holds about the account, as one JSON (no hashes, no keys)
     POST   /api/me/recovery             new recovery code (old one stops working)
     DELETE /api/me/credentials?id=…     remove a passkey (not the last one)
     GET    /api/sync                    all namespaces
     PUT    /api/sync                    { ns, data, baseVersion, updatedAt, force? } last writer wins, with a version check
     GET | POST /api/atc                 Flight Intelligence (functions/api/atc.js; uses the session, limits and JSON helpers here)

   Security:
   - Session: random 32-byte id in an HttpOnly, Secure, SameSite=Lax __Host- cookie; only its SHA-256 is stored.
     60 days, renewed when used (at most once a day); a new id on every sign-in; logout deletes it server-side.
   - CSRF: every state-changing request must carry an Origin header equal to this site's origin and a JSON body.
   - Rate limits per IP (auth) and per user (sync), counted in D1 under an HMAC of the IP / user id (see rlKey).
   - Cleanup of expired rows: at most once an hour, on any request (see maybeCleanup).
   - WebAuthn challenges are single use (deleted when read) and expire after 5 minutes.
   - Responses: application/json, no-store, nosniff. Error bodies: { ok:false, error, message } where message says what to do. */

import { adminFlag } from './stats.js';
import { deleteAllFiles } from './files.js';
import { b64u, unb64u, randomBytes, sha256, peekChallenge, verifyRegistration, verifyAuthentication, WAError, COSE_ES256, COSE_RS256 } from './webauthn.js';

export const COOKIE = '__Host-bb_session';
const DAY = 864e5;
const SESSION_MS = 60 * DAY;
const CHALLENGE_MS = 5 * 60e3;
const NAMESPACES = ['progress', 'packs', 'routes', 'settings', 'workspace', 'notes', 'ink']; // workspace + notes + ink (pen notebooks, PDF ink): My Workspace (workspace.js), item maps merged per id
const MAX_NS_BYTES = 1500000;          // D1 rows can hold 2 MB; keep a margin
const MAX_BODY = 1600000;
const LIMITS = {
  reg: [20, 3600],                     // new-account / add-passkey requests (options + verify) per IP per hour
  login: [30, 600],                    // sign-in ceremonies per IP per 10 minutes
  recovery: [6, 900],                  // recovery code attempts per IP per 15 minutes
  pw: [10, 600],                       // e-mail + password sign-in attempts per IP, and per e-mail address, per 10 minutes
  mail: [5, 3600],                     // password-reset e-mails per IP, and per address, per hour
  write: [60, 60],                     // account changes per user per minute
  sync: [120, 60],                     // sync requests per user per minute
  ai: [12, 60],                        // Flight Intelligence questions per user per minute (daily caps: functions/api/atc.js)
  voice: [40, 60],                     // radio trainer voice (speech in or out) per IP per minute (functions/api/voice.js)
  voiceday: [1500, 86400],             // the same per IP per day
  voiceall: [40000, 86400]             // the whole site per day: after that the pages fall back to the browser's own voice
};

/* ---------- http ---------- */
class HttpError extends Error { constructor(status, code, message, extra) { super(message); this.status = status; this.code = code; this.extra = extra; } }
const fail = (status, code, message, extra) => { throw new HttpError(status, code, message, extra); };

export function json(body, status, headers) {
  const h = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin' });
  if (headers) for (const [k, v] of Object.entries(headers)) { if (Array.isArray(v)) v.forEach(x => h.append(k, x)); else if (v != null) h.set(k, v); }
  return new Response(JSON.stringify(body), { status: status || 200, headers: h });
}

function cookieHeader(value, maxAgeSec) {
  return `${COOKIE}=${value}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; Secure; SameSite=Lax`;
}
function readCookie(request, name) {
  const c = request.headers.get('cookie') || '';
  for (const part of c.split(/;\s*/)) { const i = part.indexOf('='); if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1); }
  return null;
}

const STATE_CHANGING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
export function checkOrigin(request) {
  if (!STATE_CHANGING.has(request.method)) return;
  const url = new URL(request.url);
  const o = request.headers.get('origin');
  if (!o || o !== url.origin) fail(403, 'bad_origin', 'This request did not come from NORDAP itself. Reload the page and try again.');
}

async function readJson(request, required, maxBytes) {
  const ct = (request.headers.get('content-type') || '').toLowerCase();
  const text = await request.text();
  if (!text) { if (required) fail(400, 'bad_request', 'The request was empty. Reload the page and try again.'); return {}; }
  if (!ct.includes('application/json')) fail(415, 'bad_request', 'Send JSON (content-type: application/json).');
  if (maxBytes && text.length > maxBytes) fail(413, 'too_large', 'That is too much text in one go. Send less and try again.');
  if (text.length > MAX_BODY) fail(413, 'too_large', 'That is too much data to save in one go (over 1.5 MB).');
  try { const o = JSON.parse(text); if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0; return o; }
  catch (e) { fail(400, 'bad_request', 'The request was not valid JSON. Reload the page and try again.'); }
}

/* Relying party: nordap.eu in production (also for www.), the exact host on pages.dev previews and on localhost */
export function rpFor(url, env) {
  const host = url.hostname.toLowerCase();
  const fixed = (env && env.RP_ID ? String(env.RP_ID) : 'nordap.eu').toLowerCase();
  const local = host === 'localhost' || host.endsWith('.localhost');
  if (url.protocol !== 'https:' && !local) fail(400, 'insecure', 'Passkeys need a secure (https) connection. Open NORDAP at https://nordap.eu.');
  if (/^[\d.]+$/.test(host) || host.includes(':')) fail(400, 'bad_host', 'Passkeys do not work on an IP address. Use http://localhost or https://nordap.eu.');
  const rpId = (host === fixed || host.endsWith('.' + fixed)) ? fixed : host;
  return { rpId, origin: url.origin, rpName: 'NORDAP' };
}

function deviceLabel(ua) {
  ua = String(ua || '');
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /CrOS/.test(ua) ? 'ChromeOS' : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Device';
  const br = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Chrome\//.test(ua) || /CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
  return br ? os + ' · ' + br : os;
}

const hex = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');
const hashToken = async t => hex(await sha256('bb-session:' + t));

/* ---------- keyed hash for rate-limit keys ----------
   IP addresses are hashed with HMAC-SHA-256 under a server key, so a stored key cannot be turned back into an IP by trying
   all 2^32 IPv4 addresses. Key: the RL_SECRET environment variable if it is set; otherwise a random 32-byte key made once and
   kept in meta.rl_key (migration 0003), from which a fresh key is derived every UTC day. Without RL_SECRET and without the
   meta table (migration not applied yet), a random key per Worker instance is used (still not reversible, but counts are
   then per instance). */
const enc = s => new TextEncoder().encode(s);
const hmacKey = raw => crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
async function hmac(key, msg) { return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc(msg))); }
const RLK = { secret: null, secretKey: null, base: new WeakMap(), day: new Map(), instance: null };
async function baseKey(c) {        // raw bytes of the stored key, cached per D1 binding
  if (RLK.base.has(c.db)) return RLK.base.get(c.db);
  let raw = null;
  try {
    let row = await c.db.prepare("SELECT value FROM meta WHERE key = 'rl_key'").first();
    if (!row) {
      const fresh = new Uint8Array(32); crypto.getRandomValues(fresh);
      await c.db.prepare("INSERT INTO meta (key, value) VALUES ('rl_key', ?1) ON CONFLICT(key) DO NOTHING").bind(b64u(fresh)).run();
      row = await c.db.prepare("SELECT value FROM meta WHERE key = 'rl_key'").first();   // the first writer wins if two race
    }
    if (row && row.value) raw = unb64u(row.value);
  } catch (e) { raw = null; }
  if (!raw || raw.length < 16) {
    if (!RLK.instance) { RLK.instance = new Uint8Array(32); crypto.getRandomValues(RLK.instance); }
    return RLK.instance;                                    // not cached per binding: tried again once the migration is applied
  }
  RLK.base.set(c.db, raw);
  return raw;
}
async function rlKey(c) {
  const secret = c.env && typeof c.env.RL_SECRET === 'string' ? c.env.RL_SECRET.trim() : '';
  if (secret) {
    if (RLK.secret !== secret) { RLK.secretKey = await hmacKey(enc('bb-rl:' + secret)); RLK.secret = secret; }
    return RLK.secretKey;
  }
  const raw = await baseKey(c);
  const day = new Date(c.now).toISOString().slice(0, 10);
  const id = b64u(raw.slice(0, 8)) + day;
  let k = RLK.day.get(id);
  if (!k) {
    k = await hmacKey(await hmac(await hmacKey(raw), 'bb-rl-day:' + day));
    if (RLK.day.size > 8) RLK.day.clear();
    RLK.day.set(id, k);
  }
  return k;
}
async function rateKey(c, bucket, who) {
  return bucket + ':' + hex(await hmac(await rlKey(c), bucket + '|' + who)).slice(0, 32);
}

/* ---------- rate limits ---------- */
async function limit(c, bucket, who) {
  const [max, win] = LIMITS[bucket];
  const key = await rateKey(c, bucket, who);
  const now = c.now;
  const row = await c.db.prepare(
    `INSERT INTO rate_limits (key, window_start, count) VALUES (?1, ?2, 1)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN rate_limits.window_start <= ?3 THEN 1 ELSE rate_limits.count + 1 END,
       window_start = CASE WHEN rate_limits.window_start <= ?3 THEN ?2 ELSE rate_limits.window_start END
     RETURNING count, window_start`).bind(key, now, now - win * 1000).first();
  if (row && row.count > max) {
    const wait = Math.max(1, Math.ceil((row.window_start + win * 1000 - now) / 1000));
    fail(429, 'rate_limited', `Too many attempts. Wait ${wait > 90 ? Math.ceil(wait / 60) + ' minutes' : wait + ' seconds'} and try again.`, { retryAfter: wait });
  }
}
const ipOf = req => req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') || 'local';

/* ---------- cleanup ----------
   Deletes expired challenges and sessions, rate-limit rows older than a day and AI counters older than AI_KEEP_DAYS.
   Runs on any API request when the last run (meta.last_cleanup) is more than CLEANUP_EVERY ago. One conditional upsert
   claims the run, so of several requests arriving together only one does the work; it runs in waitUntil when available,
   so the response is not held up. Each instance also skips the meta lookup for a few minutes after it has looked.
   Without the meta table (migration 0003 not applied) it falls back to the old 5 % chance per request. */
const CLEANUP_EVERY = 3600e3;
const CLEANUP_LOOK = 5 * 60e3;
const AI_KEEP_DAYS = 35;
const looked = new WeakMap();      // D1 binding -> when this instance last checked
async function cleanupNow(db, now) {
  await db.batch([
    db.prepare('DELETE FROM challenges WHERE expires_at < ?1').bind(now),
    db.prepare('DELETE FROM sessions WHERE expires_at < ?1').bind(now),
    db.prepare('DELETE FROM rate_limits WHERE window_start < ?1').bind(now - DAY)
  ]);
  await db.prepare('DELETE FROM ai_usage WHERE day < ?1').bind(new Date(now - AI_KEEP_DAYS * DAY).toISOString().slice(0, 10)).run().catch(() => {}); // table from migration 0002
}
/* -> 'ran' | 'skip' | 'no_meta' */
async function maybeCleanup(db, now) {
  const seen = looked.get(db);
  if (seen && now >= seen.at && now - seen.at < CLEANUP_LOOK) return seen.noMeta ? 'no_meta' : 'skip';
  const mark = { at: now, noMeta: false };
  looked.set(db, mark);
  let claimed;
  try {
    claimed = await db.prepare(
      `INSERT INTO meta (key, value) VALUES ('last_cleanup', ?1)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value WHERE CAST(meta.value AS INTEGER) <= ?2
       RETURNING value`).bind(String(now), now - CLEANUP_EVERY).first();
  } catch (e) { mark.noMeta = true; return 'no_meta'; }
  if (!claimed) return 'skip';
  await cleanupNow(db, now);
  return 'ran';
}
function scheduleCleanup(c) {
  const p = maybeCleanup(c.db, c.now)
    .then(r => { c.cleanup = r; if (r === 'no_meta' && c.deps.random() < 0.05) return cleanupNow(c.db, c.now); })
    .catch(() => {});
  c.cleanupDone = p;
  if (c.waitUntil) c.waitUntil(p);
}

/* ---------- sessions ---------- */
async function getSession(c) {
  if (c._session !== undefined) return c._session;
  const tok = readCookie(c.request, COOKIE);
  c._session = null;
  if (!tok || !/^[A-Za-z0-9_-]{43}$/.test(tok)) return null;
  const h = await hashToken(tok);
  const row = await c.db.prepare(
    `SELECT s.id_hash, s.user_id, s.expires_at, s.last_seen_at, s.via, u.name, u.created_at AS user_created, u.recovery_created_at
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ?1 AND s.expires_at > ?2`).bind(h, c.now).first();
  if (!row) return null;
  if (c.now - row.last_seen_at > DAY) {
    await c.db.prepare('UPDATE sessions SET last_seen_at = ?1, expires_at = ?2 WHERE id_hash = ?3').bind(c.now, c.now + SESSION_MS, h).run();
    c.setCookie = cookieHeader(tok, SESSION_MS / 1000);
  }
  c._session = row;
  return row;
}
async function requireSession(c) {
  const s = await getSession(c);
  if (!s) fail(401, 'signed_out', 'You are signed out. Sign in with your passkey and try again.');
  return s;
}
/* new session id on every sign-in; the old one (if any) is deleted */
async function newSessionStmts(c, userId, via) {
  const tok = b64u(randomBytes(32));
  const h = await hashToken(tok);
  const stmts = [c.db.prepare('INSERT INTO sessions (id_hash, user_id, created_at, expires_at, last_seen_at, via, device) VALUES (?1, ?2, ?3, ?4, ?3, ?5, ?6)')
    .bind(h, userId, c.now, c.now + SESSION_MS, via, deviceLabel(c.request.headers.get('user-agent')))];
  const old = readCookie(c.request, COOKIE);
  if (old && /^[A-Za-z0-9_-]{43}$/.test(old)) stmts.push(c.db.prepare('DELETE FROM sessions WHERE id_hash = ?1').bind(await hashToken(old)));
  c.setCookie = cookieHeader(tok, SESSION_MS / 1000);
  return stmts;
}

/* ---------- recovery code ---------- */
const CROCK = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export function makeRecoveryCode() {
  const r = randomBytes(20); // 20 symbols x 5 bits = 100 bits
  let s = '';
  for (let i = 0; i < 20; i++) s += CROCK[r[i] & 31];
  return s.match(/.{5}/g).join('-');
}
export function normaliseRecovery(code) {
  return String(code || '').toUpperCase().replace(/[\s_-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
}
export async function hashRecovery(code) { return hex(await sha256('bb-recovery:' + normaliseRecovery(code))); }

/* ---------- WebAuthn ceremonies ---------- */
async function newChallenge(c, kind, userId, data) {
  const ch = b64u(randomBytes(32));
  await c.db.prepare('INSERT INTO challenges (challenge, kind, user_id, data, expires_at) VALUES (?1, ?2, ?3, ?4, ?5)')
    .bind(ch, kind, userId || null, data ? JSON.stringify(data) : null, c.now + CHALLENGE_MS).run();
  return ch;
}
async function takeChallenge(c, cred, kind) {
  const ch = cred && cred.response ? peekChallenge(cred.response.clientDataJSON) : null;
  if (!ch) fail(400, 'bad_request', 'The passkey response was incomplete. Try again.');
  const row = await c.db.prepare('DELETE FROM challenges WHERE challenge = ?1 AND kind = ?2 RETURNING user_id, data, expires_at').bind(ch, kind).first();
  if (!row || row.expires_at < c.now) fail(400, 'expired', 'That passkey request has expired or was already used. Start again.');
  return { challenge: ch, userId: row.user_id, data: row.data ? JSON.parse(row.data) : {} };
}
const credJson = x => x && typeof x === 'object' ? x : null;
const cleanName = n => { const s = String(n == null ? '' : n).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 60); return s || null; };

async function registerOptions(c) {
  const body = await readJson(c.request, false);
  const rp = rpFor(c.url, c.env);
  await limit(c, 'reg', ipOf(c.request));
  const s = await getSession(c);
  let userId, userName, display, exclude = [];
  if (s) { // add a passkey to the signed-in account
    userId = s.user_id;
    display = s.name || 'NORDAP pilot';
    const r = await c.db.prepare('SELECT id, transports FROM credentials WHERE user_id = ?1').bind(userId).all();
    exclude = (r.results || []).map(x => ({ type: 'public-key', id: x.id, transports: x.transports ? JSON.parse(x.transports) : undefined }));
  } else {
    userId = b64u(randomBytes(16));
    display = cleanName(body.name) || 'NORDAP pilot';
  }
  userName = display + ' · NORDAP';
  const challenge = await newChallenge(c, 'reg', userId, s ? { addTo: userId } : { newUser: true, name: cleanName(body.name) });
  return json({
    ok: true, mode: s ? 'add' : 'new',
    options: {
      challenge, rp: { id: rp.rpId, name: rp.rpName },
      user: { id: userId, name: userName, displayName: display },
      pubKeyCredParams: [{ type: 'public-key', alg: COSE_ES256 }, { type: 'public-key', alg: COSE_RS256 }],
      timeout: CHALLENGE_MS, attestation: 'none',
      authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
      excludeCredentials: exclude,
      hints: ['client-device', 'hybrid']
    }
  }, 200, { 'set-cookie': c.setCookie });
}

async function registerVerify(c) {
  const body = await readJson(c.request, true);
  const cred = credJson(body.credential);
  const rp = rpFor(c.url, c.env);
  await limit(c, 'reg', ipOf(c.request));
  const ch = await takeChallenge(c, cred, 'reg');
  const s = await getSession(c);
  if (ch.data.addTo && (!s || s.user_id !== ch.data.addTo)) fail(401, 'signed_out', 'You were signed out while adding the passkey. Sign in and try again.');
  const v = await verifyRegistration(cred, { challenge: ch.challenge, origin: rp.origin, rpId: rp.rpId, requireUV: true });
  const exists = await c.db.prepare('SELECT user_id FROM credentials WHERE id = ?1').bind(v.credentialId).first();
  if (exists) fail(409, 'exists', 'This passkey is already linked to a NORDAP account. Use “Sign in” instead.');
  const userId = ch.userId;
  const label = deviceLabel(c.request.headers.get('user-agent'));
  const stmts = [];
  let recoveryCode = null;
  if (ch.data.newUser) {
    recoveryCode = makeRecoveryCode();
    stmts.push(c.db.prepare('INSERT INTO users (id, name, recovery_hash, recovery_created_at, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?4, ?4)')
      .bind(userId, ch.data.name || null, await hashRecovery(recoveryCode), c.now));
  }
  /* aaguid (the authenticator model id) is not stored: always NULL; the column stays for compatibility */
  stmts.push(c.db.prepare(`INSERT INTO credentials (id, user_id, public_key, alg, sign_count, transports, name, aaguid, backup_eligible, backed_up, created_at, last_used_at)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?11)`)
    .bind(v.credentialId, userId, JSON.stringify(v.jwk), v.alg, v.signCount, JSON.stringify(v.transports), label, null, v.backupEligible ? 1 : 0, v.backedUp ? 1 : 0, c.now));
  if (ch.data.newUser) stmts.push(...await newSessionStmts(c, userId, 'signup'));
  await c.db.batch(stmts);
  if (ch.data.newUser) await noteTerms(c, userId);
  return json({ ok: true, created: !!ch.data.newUser, user: { id: userId, name: ch.data.name || (s && s.name) || null }, credential: { id: v.credentialId, name: label, synced: v.backupEligible }, recoveryCode },
    200, { 'set-cookie': c.setCookie });
}

async function loginOptions(c) {
  await readJson(c.request, false);
  const rp = rpFor(c.url, c.env);
  await limit(c, 'login', ipOf(c.request));
  const challenge = await newChallenge(c, 'auth', null, null);
  return json({ ok: true, options: { challenge, rpId: rp.rpId, timeout: CHALLENGE_MS, userVerification: 'required', allowCredentials: [], hints: ['client-device', 'hybrid'] } });
}

async function loginVerify(c) {
  const body = await readJson(c.request, true);
  const cred = credJson(body.credential);
  const rp = rpFor(c.url, c.env);
  await limit(c, 'login', ipOf(c.request));
  const ch = await takeChallenge(c, cred, 'auth');
  const id = cred && typeof cred.id === 'string' ? cred.id : '';
  const row = id ? await c.db.prepare('SELECT c.id, c.user_id, c.public_key, c.alg, c.sign_count, u.name FROM credentials c JOIN users u ON u.id = c.user_id WHERE c.id = ?1').bind(id).first() : null;
  if (!row) fail(400, 'unknown_passkey', 'This passkey is not linked to a NORDAP account any more. Sign in with your recovery code, or create a new account. You can delete the old passkey in your device’s password settings.');
  if (cred.response.userHandle && cred.response.userHandle !== row.user_id) fail(400, 'unknown_passkey', 'This passkey belongs to a different account. Try again and pick the right passkey.');
  const v = await verifyAuthentication(cred, { challenge: ch.challenge, origin: rp.origin, rpId: rp.rpId, requireUV: true }, { jwk: JSON.parse(row.public_key), alg: row.alg, signCount: row.sign_count });
  await c.db.batch([
    c.db.prepare('UPDATE credentials SET sign_count = ?1, last_used_at = ?2, backed_up = ?3 WHERE id = ?4').bind(v.signCount, c.now, v.backedUp ? 1 : 0, row.id),
    ...await newSessionStmts(c, row.user_id, 'passkey')
  ]);
  return json({ ok: true, user: { id: row.user_id, name: row.name || null } }, 200, { 'set-cookie': c.setCookie });
}

async function recovery(c) {
  const body = await readJson(c.request, true);
  await limit(c, 'recovery', ipOf(c.request));
  const norm = normaliseRecovery(body.code);
  if (!/^[0-9A-Z]{20}$/.test(norm)) fail(400, 'bad_code', 'A recovery code has 20 letters and digits, like ABCDE-12345-FGHJK-67890. Check it and try again.');
  const u = await c.db.prepare('SELECT id, name FROM users WHERE recovery_hash = ?1').bind(await hashRecovery(norm)).first();
  if (!u) fail(400, 'bad_code', 'That recovery code does not match an account. Check for typos, or use the newest code if you have made a new one.');
  const fresh = makeRecoveryCode();
  const n = await c.db.prepare('SELECT COUNT(*) AS n FROM credentials WHERE user_id = ?1').bind(u.id).first();
  await c.db.batch([
    c.db.prepare('UPDATE users SET recovery_hash = ?1, recovery_created_at = ?2, updated_at = ?2 WHERE id = ?3').bind(await hashRecovery(fresh), c.now, u.id),
    ...await newSessionStmts(c, u.id, 'recovery')
  ]);
  return json({ ok: true, user: { id: u.id, name: u.name || null }, recoveryCode: fresh, passkeys: n ? n.n : 0 }, 200, { 'set-cookie': c.setCookie });
}

async function logout(c) {
  await readJson(c.request, false);
  const tok = readCookie(c.request, COOKIE);
  if (tok && /^[A-Za-z0-9_-]{43}$/.test(tok)) await c.db.prepare('DELETE FROM sessions WHERE id_hash = ?1').bind(await hashToken(tok)).run();
  return json({ ok: true }, 200, { 'set-cookie': cookieHeader('', 0) });
}

/* ---------- e-mail and password ----------
   Passwords are stored as PBKDF2-SHA-256 (100 000 iterations, the most Cloudflare Workers allow; 16-byte random salt).
   Sign-in errors never say whether the address exists. Reset links are one-time challenges (kind 'pwreset', 1 hour), sent
   by e-mail through Resend when RESEND_API_KEY and MAIL_FROM are set; without them the reset form says so and points to the
   recovery code. The two columns are added on first use (migration 0007, idempotent). */
const PW_ITER = 100000, RESET_MS = 60 * 60e3, VERIFY_MS = 7 * DAY;
const pwColsOk = new WeakSet();   // per D1 binding
/* The version of the terms of use (terms.html, "Last updated") that a new account accepts. Kept per account, so it can be
   shown which terms an account was created under. The table is made on first use (also in migrations/0009_errors_terms.sql).
   Never stops a sign-up: if the note cannot be written, the account is still made. */
export const TERMS_VERSION = '2026-12-02';
const termsOk = new WeakSet();
async function ensureTerms(c) {
  if (termsOk.has(c.db)) return;
  await c.db.prepare('CREATE TABLE IF NOT EXISTS terms_accept (user_id TEXT NOT NULL, version TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (user_id, version))').run();
  termsOk.add(c.db);
}
async function noteTerms(c, userId) {
  try { await ensureTerms(c); await c.db.prepare('INSERT INTO terms_accept (user_id, version, at) VALUES (?1, ?2, ?3) ON CONFLICT(user_id, version) DO NOTHING').bind(userId, TERMS_VERSION, c.now).run(); }
  catch (e) { console.error('nordap terms', e && e.message); }
}
async function ensurePasswordColumns(c) {
  if (pwColsOk.has(c.db)) return;
  try { await c.db.prepare('SELECT password_hash, password_set_at FROM users LIMIT 1').first(); pwColsOk.add(c.db); return; } catch (e) {}
  for (const sql of ['ALTER TABLE users ADD COLUMN password_hash TEXT', 'ALTER TABLE users ADD COLUMN password_set_at INTEGER']) {
    try { await c.db.prepare(sql).run(); } catch (e) { if (!/duplicate column/i.test(String(e && e.message))) throw e; }
  }
  pwColsOk.add(c.db);
}
async function pbkdf2(password, salt, iter) {
  const key = await crypto.subtle.importKey('raw', enc(String(password)), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256));
}
async function hashPassword(password) {
  const salt = randomBytes(16);
  return 'pbkdf2-sha256$' + PW_ITER + '$' + b64u(salt) + '$' + b64u(await pbkdf2(password, salt, PW_ITER));
}
async function checkPassword(password, stored) {
  const m = /^pbkdf2-sha256\$(\d+)\$([A-Za-z0-9_-]+)\$([A-Za-z0-9_-]+)$/.exec(String(stored || ''));
  if (!m) { await pbkdf2(password, randomBytes(16), PW_ITER); return false; } // same work either way
  const got = await pbkdf2(password, unb64u(m[2]), +m[1]), want = unb64u(m[3]);
  if (got.length !== want.length) return false;
  let d = 0; for (let i = 0; i < got.length; i++) d |= got[i] ^ want[i];
  return d === 0;
}
const cleanEmail = e => String(e == null ? '' : e).trim().toLowerCase();
const okEmail = e => e.length <= 254 && /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i.test(e);
function checkNewPassword(pw, email) {
  pw = String(pw == null ? '' : pw);
  if (pw.length < 8) fail(400, 'weak_password', 'Use a password of at least 8 characters.');
  if (pw.length > 200) fail(400, 'weak_password', 'That password is too long (200 characters at most).');
  if (email && pw.toLowerCase() === email) fail(400, 'weak_password', 'Your password cannot be your e-mail address.');
  return pw;
}
const mailOn = env => !!(env && env.RESEND_API_KEY && env.MAIL_FROM);
async function sendMail(c, to, subject, text) {
  const f = (c.deps && c.deps.fetch) || fetch;
  const r = await f('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + c.env.RESEND_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ from: c.env.MAIL_FROM, to: [to], subject, text }) });
  if (!r.ok) { console.error('nordap mail: status ' + r.status); fail(502, 'mail_failed', 'The e-mail could not be sent. Try again in a few minutes.'); }
}

/* a one-time link that confirms an address (kind 'emailverify'); data.email set = the new address of an e-mail change */
async function sendVerify(c, userId, email, change) {
  if (!mailOn(c.env)) return false;
  const token = b64u(randomBytes(32));
  await c.db.prepare("DELETE FROM challenges WHERE kind = 'emailverify' AND user_id = ?1").bind(userId).run();
  await c.db.prepare('INSERT INTO challenges (challenge, kind, user_id, data, expires_at) VALUES (?1, ?2, ?3, ?4, ?5)')
    .bind(await sha256hex('bb-verify:' + token), 'emailverify', userId, JSON.stringify({ email }), c.now + VERIFY_MS).run();
  const link = c.url.origin + '/profile.html#verify=' + token;
  await sendMail(c, email, change ? 'Confirm your new e-mail address for NORDAP' : 'Confirm your e-mail address for NORDAP',
    (change ? 'You asked to use this address for your NORDAP account.' : 'Welcome to NORDAP. Confirm that this is your e-mail address:') +
    '\n\n' + link + '\n\nThe link works once, for seven days. If it was not you, ignore this e-mail.\n\nNORDAP · Nordic Aviation Platform · nordap.eu');
  return true;
}

/* POST /api/auth/signup { email, password, name? } – new account with e-mail and password */
async function pwSignup(c) {
  const body = await readJson(c.request, true);
  await limit(c, 'reg', ipOf(c.request));
  await ensurePasswordColumns(c);
  const email = cleanEmail(body.email);
  if (!okEmail(email)) fail(400, 'bad_email', 'Type a valid e-mail address.');
  const pw = checkNewPassword(body.password, email);
  const taken = await c.db.prepare('SELECT id FROM users WHERE email = ?1').bind(email).first();
  if (taken) fail(409, 'email_taken', 'There is already an account with this e-mail address. Sign in instead, or use “Forgot password”.');
  const userId = b64u(randomBytes(16)), recoveryCode = makeRecoveryCode(), name = cleanName(body.name);
  await c.db.batch([
    c.db.prepare('INSERT INTO users (id, name, email, password_hash, password_set_at, recovery_hash, recovery_created_at, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?5, ?5, ?5)')
      .bind(userId, name, email, await hashPassword(pw), c.now, await hashRecovery(recoveryCode)),
    ...await newSessionStmts(c, userId, 'password')
  ]);
  await noteTerms(c, userId);
  let verifySent = false;
  try { verifySent = await sendVerify(c, userId, email, false); } catch (e) { verifySent = false; } // the account works anyway; the e-mail can be sent again
  return json({ ok: true, created: true, user: { id: userId, name }, recoveryCode, verifySent }, 200, { 'set-cookie': c.setCookie });
}
/* POST /api/auth/password { email, password } – sign in */
async function pwLogin(c) {
  const body = await readJson(c.request, true);
  const email = cleanEmail(body.email);
  await limit(c, 'pw', ipOf(c.request));
  await limit(c, 'pw', 'email|' + email);
  await ensurePasswordColumns(c);
  const u = okEmail(email) ? await c.db.prepare('SELECT id, name, password_hash FROM users WHERE email = ?1').bind(email).first() : null;
  const ok = await checkPassword(String(body.password == null ? '' : body.password), u && u.password_hash);
  if (!u || !ok) fail(400, 'bad_login', 'The e-mail address or the password is wrong. Check both and try again.');
  await c.db.batch(await newSessionStmts(c, u.id, 'password'));
  return json({ ok: true, user: { id: u.id, name: u.name || null } }, 200, { 'set-cookie': c.setCookie });
}
/* POST /api/auth/forgot { email } – e-mail a one-time reset link (same answer whether or not the address has an account) */
async function pwForgot(c) {
  const body = await readJson(c.request, true);
  const email = cleanEmail(body.email);
  if (!okEmail(email)) fail(400, 'bad_email', 'Type a valid e-mail address.');
  if (!mailOn(c.env)) fail(503, 'no_mail', 'Password reset by e-mail is not switched on yet. Sign in with your recovery code instead.');
  await limit(c, 'mail', ipOf(c.request));
  await limit(c, 'mail', 'email|' + email);
  await ensurePasswordColumns(c);
  const u = await c.db.prepare('SELECT id FROM users WHERE email = ?1').bind(email).first();
  if (u) {
    const token = b64u(randomBytes(32));
    await c.db.prepare('INSERT INTO challenges (challenge, kind, user_id, data, expires_at) VALUES (?1, ?2, ?3, NULL, ?4)').bind(await sha256hex('bb-reset:' + token), 'pwreset', u.id, c.now + RESET_MS).run();
    const link = c.url.origin + '/profile.html#reset=' + token;
    await sendMail(c, email, 'Reset your NORDAP password',
      'Someone (hopefully you) asked to reset the password of your NORDAP account.\n\nChoose a new password here (the link works once, for one hour):\n' + link +
      '\n\nIf it was not you, ignore this e-mail: nothing changes.\n\nNORDAP · Nordic Aviation Platform · nordap.eu');
  }
  return json({ ok: true, sent: true });
}
/* POST /api/auth/reset { token, password } – set a new password from the e-mailed link, and sign in */
async function pwReset(c) {
  const body = await readJson(c.request, true);
  await limit(c, 'recovery', ipOf(c.request));
  await ensurePasswordColumns(c);
  const token = String(body.token || '');
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) fail(400, 'expired', 'This reset link is not valid. Ask for a new one.');
  checkNewPassword(body.password);    // a too-short password must not use up the link
  const row = await c.db.prepare("DELETE FROM challenges WHERE challenge = ?1 AND kind = 'pwreset' RETURNING user_id, expires_at").bind(await sha256hex('bb-reset:' + token)).first();
  if (!row || row.expires_at < c.now) fail(400, 'expired', 'This reset link has expired or was already used. Ask for a new one.');
  const u = await c.db.prepare('SELECT id, name, email FROM users WHERE id = ?1').bind(row.user_id).first();
  if (!u) fail(400, 'expired', 'This reset link is not valid any more. Ask for a new one.');
  const pw = checkNewPassword(body.password, u.email);
  await c.db.batch([
    c.db.prepare('UPDATE users SET password_hash = ?1, password_set_at = ?2, email_verified_at = COALESCE(email_verified_at, ?2), updated_at = ?2 WHERE id = ?3').bind(await hashPassword(pw), c.now, u.id),
    c.db.prepare('DELETE FROM sessions WHERE user_id = ?1').bind(u.id),               // signed out everywhere else
    ...await newSessionStmts(c, u.id, 'password')
  ]);
  return json({ ok: true, user: { id: u.id, name: u.name || null } }, 200, { 'set-cookie': c.setCookie });
}
/* POST /api/me/password { email?, current?, password } – add e-mail + password to an account, or change the password */
async function mePassword(c) {
  const s = await requireSession(c);
  await limit(c, 'write', s.user_id);
  await limit(c, 'pw', 'user|' + s.user_id);
  await ensurePasswordColumns(c);
  const body = await readJson(c.request, true);
  const u = await c.db.prepare('SELECT email, password_hash FROM users WHERE id = ?1').bind(s.user_id).first();
  let email = u && u.email;
  if (u && u.password_hash) {
    if (!(await checkPassword(String(body.current == null ? '' : body.current), u.password_hash))) fail(400, 'bad_current', 'Your current password is wrong.');
  } else {
    email = cleanEmail(body.email);
    if (!okEmail(email)) fail(400, 'bad_email', 'Type a valid e-mail address.');
    const taken = await c.db.prepare('SELECT id FROM users WHERE email = ?1 AND id <> ?2').bind(email, s.user_id).first();
    if (taken) fail(409, 'email_taken', 'There is already an account with this e-mail address.');
  }
  const pw = checkNewPassword(body.password, email);
  await c.db.prepare('UPDATE users SET email = ?1, password_hash = ?2, password_set_at = ?3, updated_at = ?3 WHERE id = ?4').bind(email, await hashPassword(pw), c.now, s.user_id).run();
  if (!(u && u.password_hash)) { try { await sendVerify(c, s.user_id, email, false); } catch (e) {} }
  return json({ ok: true, email }, 200, { 'set-cookie': c.setCookie });
}
/* POST /api/auth/verify { token } – confirm an address from the e-mailed link (also completes an e-mail change) */
async function emailVerify(c) {
  const body = await readJson(c.request, true);
  await limit(c, 'recovery', ipOf(c.request));
  await ensurePasswordColumns(c);
  const token = String(body.token || '');
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) fail(400, 'expired', 'This confirmation link is not valid. Ask for a new one on your account page.');
  const row = await c.db.prepare("DELETE FROM challenges WHERE challenge = ?1 AND kind = 'emailverify' RETURNING user_id, data, expires_at").bind(await sha256hex('bb-verify:' + token)).first();
  if (!row || row.expires_at < c.now) fail(400, 'expired', 'This confirmation link has expired or was already used. Ask for a new one on your account page.');
  const email = cleanEmail((JSON.parse(row.data || '{}') || {}).email);
  const taken = await c.db.prepare('SELECT id FROM users WHERE email = ?1 AND id <> ?2').bind(email, row.user_id).first();
  if (taken) fail(409, 'email_taken', 'Another account uses this e-mail address now.');
  const r = await c.db.prepare('UPDATE users SET email = ?1, email_verified_at = ?2, updated_at = ?2 WHERE id = ?3 RETURNING id').bind(email, c.now, row.user_id).first();
  if (!r) fail(400, 'expired', 'This confirmation link is not valid any more.');
  return json({ ok: true, email });
}
/* POST /api/me/verify – send the confirmation link again */
async function meVerifyAgain(c) {
  const s = await requireSession(c);
  await readJson(c.request, false);
  await limit(c, 'mail', 'user|' + s.user_id);
  await ensurePasswordColumns(c);
  const u = await c.db.prepare('SELECT email, email_verified_at FROM users WHERE id = ?1').bind(s.user_id).first();
  if (!u || !u.email) fail(400, 'bad_email', 'Add an e-mail address first.');
  if (u.email_verified_at) return json({ ok: true, verified: true }, 200, { 'set-cookie': c.setCookie });
  if (!mailOn(c.env)) fail(503, 'no_mail', 'E-mail is not switched on yet.');
  await sendVerify(c, s.user_id, u.email, false);
  return json({ ok: true, sent: true }, 200, { 'set-cookie': c.setCookie });
}
/* POST /api/me/email { email, current } – change the address: a link goes to the new address, the change happens when it is used */
async function meEmail(c) {
  const s = await requireSession(c);
  await limit(c, 'write', s.user_id);
  await limit(c, 'mail', 'user|' + s.user_id);
  await ensurePasswordColumns(c);
  const body = await readJson(c.request, true);
  const u = await c.db.prepare('SELECT email, password_hash FROM users WHERE id = ?1').bind(s.user_id).first();
  if (u && u.password_hash && !(await checkPassword(String(body.current == null ? '' : body.current), u.password_hash))) fail(400, 'bad_current', 'Your current password is wrong.');
  const email = cleanEmail(body.email);
  if (!okEmail(email)) fail(400, 'bad_email', 'Type a valid e-mail address.');
  if (u && email === u.email) fail(400, 'same_email', 'That is already your e-mail address.');
  const taken = await c.db.prepare('SELECT id FROM users WHERE email = ?1 AND id <> ?2').bind(email, s.user_id).first();
  if (taken) fail(409, 'email_taken', 'There is already an account with this e-mail address.');
  if (!mailOn(c.env)) fail(503, 'no_mail', 'E-mail is not switched on yet, so the address cannot be changed.');
  await sendVerify(c, s.user_id, email, true);
  return json({ ok: true, pending: email }, 200, { 'set-cookie': c.setCookie });
}
const sha256hex = async s => hex(await sha256(s));

/* ---------- account ---------- */
async function meGet(c) {
  const s = await getSession(c);
  if (!s) return json({ ok: true, user: null }); // signed out is a normal answer here (no 401 noise in the console)
  await ensurePasswordColumns(c);
  const pw = await c.db.prepare('SELECT email, email_verified_at, password_hash FROM users WHERE id = ?1').bind(s.user_id).first();
  const [creds, data] = await Promise.all([
    c.db.prepare('SELECT id, name, created_at, last_used_at, backup_eligible, transports FROM credentials WHERE user_id = ?1 ORDER BY created_at').bind(s.user_id).all(),
    c.db.prepare('SELECT ns, version, updated_at, LENGTH(data) AS bytes FROM user_data WHERE user_id = ?1').bind(s.user_id).all()
  ]);
  return json({
    ok: true,
    user: { id: s.user_id, name: s.name || null, created: s.user_created, signedInWith: s.via || null, email: pw ? pw.email || null : null, emailVerified: !!(pw && pw.email_verified_at), hasPassword: !!(pw && pw.password_hash), admin: await adminFlag(c) },
    mail: mailOn(c.env),
    recovery: { created: s.recovery_created_at || null },
    credentials: (creds.results || []).map(x => ({ id: x.id, name: x.name, created: x.created_at, lastUsed: x.last_used_at, synced: !!x.backup_eligible })),
    data: (data.results || []).map(x => ({ ns: x.ns, version: x.version, updatedAt: x.updated_at, bytes: x.bytes }))
  }, 200, { 'set-cookie': c.setCookie });
}
async function mePatch(c) {
  const s = await requireSession(c);
  await limit(c, 'write', s.user_id);
  const body = await readJson(c.request, true);
  const name = cleanName(body.name);
  await c.db.prepare('UPDATE users SET name = ?1, updated_at = ?2 WHERE id = ?3').bind(name, c.now, s.user_id).run();
  return json({ ok: true, user: { id: s.user_id, name } }, 200, { 'set-cookie': c.setCookie });
}
async function meDelete(c) {
  const s = await requireSession(c);
  const body = await readJson(c.request, true);
  if (body.confirm !== 'delete') fail(400, 'confirm', 'Confirm that you want to delete the account.');
  const id = s.user_id;
  await c.db.batch([
    c.db.prepare('DELETE FROM user_data WHERE user_id = ?1').bind(id),
    c.db.prepare('DELETE FROM sessions WHERE user_id = ?1').bind(id),
    c.db.prepare('DELETE FROM credentials WHERE user_id = ?1').bind(id),
    c.db.prepare('DELETE FROM challenges WHERE user_id = ?1').bind(id),
    c.db.prepare('DELETE FROM users WHERE id = ?1').bind(id)
  ]);
  await c.db.prepare('DELETE FROM ai_usage WHERE user_id = ?1').bind(id).run().catch(() => {}); // Flight Intelligence counters (table from migration 0002; absent is fine)
  await c.db.prepare('DELETE FROM terms_accept WHERE user_id = ?1').bind(id).run().catch(() => {}); // accepted terms (table made on first sign-up; absent is fine)
  await deleteAllFiles(c.env, id).catch(e => console.error('nordap files delete', e && e.message)); // document files in the cloud (R2), if switched on
  return json({ ok: true, deleted: true }, 200, { 'set-cookie': cookieHeader('', 0) });
}
/* GET /api/me/export – everything the server holds about the signed-in user, as one JSON (no hashes, no keys) */
async function meExport(c) {
  const s = await requireSession(c);
  await limit(c, 'sync', s.user_id);
  const db = c.db, id = s.user_id;
  const [u, creds, sess, data] = await Promise.all([
    db.prepare('SELECT id, name, email, email_verified_at, recovery_created_at, created_at, updated_at FROM users WHERE id = ?1').bind(id).first(),
    db.prepare('SELECT name, created_at, last_used_at, transports, backup_eligible, backed_up FROM credentials WHERE user_id = ?1 ORDER BY created_at').bind(id).all(),
    db.prepare('SELECT id_hash, created_at, expires_at, last_seen_at, via, device FROM sessions WHERE user_id = ?1 ORDER BY created_at').bind(id).all(),
    db.prepare('SELECT ns, data, version, updated_at, stored_at FROM user_data WHERE user_id = ?1 ORDER BY ns').bind(id).all()
  ]);
  let ai = [];
  try { ai = ((await db.prepare('SELECT day, requests, tokens FROM ai_usage WHERE user_id = ?1 ORDER BY day').bind(id).all()).results || []); } catch (e) { ai = []; } // migration 0002
  let terms = [];
  try { terms = ((await db.prepare('SELECT version, at FROM terms_accept WHERE user_id = ?1 ORDER BY at').bind(id).all()).results || []); } catch (e) { terms = []; } // made on first sign-up
  const iso = t => t == null ? null : new Date(t).toISOString();
  const tok = readCookie(c.request, COOKIE);
  const cur = tok && /^[A-Za-z0-9_-]{43}$/.test(tok) ? await hashToken(tok) : null;
  const namespaces = {};
  for (const x of data.results || []) { let d = null; try { d = JSON.parse(x.data); } catch (e) { d = x.data; } namespaces[x.ns] = { version: x.version, updatedAt: iso(x.updated_at), storedAt: iso(x.stored_at), data: d }; }
  return json({
    ok: true,
    exported: iso(c.now),
    user: u ? { id: u.id, name: u.name || null, email: u.email || null, emailVerified: iso(u.email_verified_at), recoveryCodeCreated: iso(u.recovery_created_at), created: iso(u.created_at), updated: iso(u.updated_at) } : null,
    passkeys: (creds.results || []).map(x => { let tr = null; try { tr = x.transports ? JSON.parse(x.transports) : null; } catch (e) {} return { device: x.name || null, created: iso(x.created_at), lastUsed: iso(x.last_used_at), transports: tr, synced: !!x.backup_eligible, backedUp: !!x.backed_up }; }),
    sessions: (sess.results || []).map(x => ({ device: x.device || null, signedInWith: x.via || null, created: iso(x.created_at), lastSeen: iso(x.last_seen_at), expires: iso(x.expires_at), thisDevice: x.id_hash === cur })),
    termsAccepted: terms.map(x => ({ version: x.version, accepted: iso(x.at) })),
    syncedData: namespaces,
    aiUsage: ai.map(x => ({ day: x.day, requests: x.requests, tokens: x.tokens })),
    notes: 'Not included: the passkeys\' public keys, the stored hashes of the session id and recovery code, and rate-limit counters (keyed hashes that cannot be linked back to you).'
  }, 200, { 'set-cookie': c.setCookie });
}
async function newRecovery(c) {
  const s = await requireSession(c);
  await limit(c, 'write', s.user_id);
  await readJson(c.request, false);
  const code = makeRecoveryCode();
  await c.db.prepare('UPDATE users SET recovery_hash = ?1, recovery_created_at = ?2, updated_at = ?2 WHERE id = ?3').bind(await hashRecovery(code), c.now, s.user_id).run();
  return json({ ok: true, recoveryCode: code, created: c.now }, 200, { 'set-cookie': c.setCookie });
}
async function credDelete(c) {
  const s = await requireSession(c);
  await limit(c, 'write', s.user_id);
  const id = c.url.searchParams.get('id') || '';
  const all = await c.db.prepare('SELECT id FROM credentials WHERE user_id = ?1').bind(s.user_id).all();
  const list = (all.results || []).map(x => x.id);
  if (!list.includes(id)) fail(404, 'not_found', 'That passkey is not on your account. Reload the page to see the current list.');
  await ensurePasswordColumns(c);
  const hasPw = await c.db.prepare('SELECT password_hash FROM users WHERE id = ?1').bind(s.user_id).first();
  if (list.length < 2 && !(hasPw && hasPw.password_hash)) fail(409, 'last_passkey', 'This is your only passkey. Add a passkey on another device first, then remove this one.');
  await c.db.prepare('DELETE FROM credentials WHERE id = ?1 AND user_id = ?2').bind(id, s.user_id).run();
  return json({ ok: true, removed: id }, 200, { 'set-cookie': c.setCookie });
}

/* ---------- sync ---------- */
async function syncGet(c) {
  const s = await requireSession(c);
  await limit(c, 'sync', s.user_id);
  const r = await c.db.prepare('SELECT ns, data, version, updated_at FROM user_data WHERE user_id = ?1').bind(s.user_id).all();
  const ns = {};
  for (const x of r.results || []) { let d = {}; try { d = JSON.parse(x.data); } catch (e) {} ns[x.ns] = { data: d, version: x.version, updatedAt: x.updated_at }; }
  return json({ ok: true, ns, serverTime: c.now }, 200, { 'set-cookie': c.setCookie });
}
async function syncPut(c) {
  const s = await requireSession(c);
  await limit(c, 'sync', s.user_id);
  const body = await readJson(c.request, true);
  const ns = body.ns;
  if (!NAMESPACES.includes(ns)) fail(400, 'bad_ns', 'Unknown data group. Reload the page to get the latest NORDAP.');
  if (!body.data || typeof body.data !== 'object' || Array.isArray(body.data)) fail(400, 'bad_request', 'Nothing to save.');
  const text = JSON.stringify(body.data);
  if (new TextEncoder().encode(text).length > MAX_NS_BYTES) fail(413, 'too_large', 'This data is over 1.5 MB, too large to sync. Delete old briefing packs or routes, then try again.');
  const base = Number.isInteger(body.baseVersion) ? body.baseVersion : 0;
  let at = Number(body.updatedAt) || c.now;
  at = Math.min(at, c.now + 5 * 60e3); // a fast device clock cannot win every conflict forever
  let res;
  if (body.force === true) {
    res = await c.db.prepare(`INSERT INTO user_data (user_id, ns, data, version, updated_at, stored_at) VALUES (?1, ?2, ?3, 1, ?4, ?5)
       ON CONFLICT(user_id, ns) DO UPDATE SET data = excluded.data, version = user_data.version + 1, updated_at = excluded.updated_at, stored_at = excluded.stored_at
       RETURNING version, updated_at`).bind(s.user_id, ns, text, at, c.now).first();
  } else if (base === 0) {
    res = await c.db.prepare(`INSERT INTO user_data (user_id, ns, data, version, updated_at, stored_at) VALUES (?1, ?2, ?3, 1, ?4, ?5)
       ON CONFLICT(user_id, ns) DO NOTHING RETURNING version, updated_at`).bind(s.user_id, ns, text, at, c.now).first();
  } else {
    res = await c.db.prepare(`UPDATE user_data SET data = ?1, version = version + 1, updated_at = ?2, stored_at = ?3
       WHERE user_id = ?4 AND ns = ?5 AND version = ?6 RETURNING version, updated_at`).bind(text, at, c.now, s.user_id, ns, base).first();
  }
  if (!res) {
    const cur = await c.db.prepare('SELECT data, version, updated_at FROM user_data WHERE user_id = ?1 AND ns = ?2').bind(s.user_id, ns).first();
    let d = {}; try { d = cur ? JSON.parse(cur.data) : {}; } catch (e) {}
    return json({ ok: false, error: 'conflict', message: 'Another device saved newer data. NORDAP will merge and try again.', current: cur ? { data: d, version: cur.version, updatedAt: cur.updated_at } : { data: {}, version: 0, updatedAt: 0 } }, 409, { 'set-cookie': c.setCookie });
  }
  return json({ ok: true, ns, version: res.version, updatedAt: res.updated_at }, 200, { 'set-cookie': c.setCookie });
}

/* ---------- endpoint wrapper ---------- */
export function endpoint(methods, deps) {
  return async function onRequest(ctx) {
    const request = ctx.request, env = ctx.env || {};
    const d = Object.assign({ now: () => Date.now(), random: Math.random }, deps || {});
    try {
      const h = methods[request.method];
      if (!h) return json({ ok: false, error: 'method', message: 'Use ' + Object.keys(methods).join(' or ') + '.' }, 405, { allow: Object.keys(methods).join(', ') });
      if (!env.DB) return json({ ok: false, error: 'no_db', message: 'Accounts are not switched on for this site yet. Everything still works and is saved in this browser.' }, 503);
      checkOrigin(request);
      const c = { request, env, db: env.DB, url: new URL(request.url), now: d.now(), deps: d, waitUntil: ctx.waitUntil ? p => ctx.waitUntil(p) : null, setCookie: null };
      scheduleCleanup(c);
      return await h(c);
    } catch (e) {
      if (e instanceof HttpError) {
        const extra = e.extra || {};
        return json(Object.assign({ ok: false, error: e.code, message: e.message }, extra), e.status, extra.retryAfter ? { 'retry-after': String(extra.retryAfter) } : null);
      }
      if (e instanceof WAError) return json({ ok: false, error: e.code, message: e.message + ' Try again, or use another passkey.' }, 400);
      console.error('nordap api error', e && e.stack || e);
      return json({ ok: false, error: 'server', message: 'Something went wrong on our side. Your data is still saved in this browser. Try again in a minute.' }, 500);
    }
  };
}

export const handlers = { emailVerify, meVerifyAgain, meEmail, pwSignup, pwLogin, pwForgot, pwReset, mePassword, registerOptions, registerVerify, loginOptions, loginVerify, recovery, logout, meGet, mePatch, meDelete, meExport, newRecovery, credDelete, syncGet, syncPut };
export const onRegisterOptions = endpoint({ POST: registerOptions });
export const onRegisterVerify = endpoint({ POST: registerVerify });
export const onLoginOptions = endpoint({ POST: loginOptions });
export const onLoginVerify = endpoint({ POST: loginVerify });
export const onRecovery = endpoint({ POST: recovery });
export const onLogout = endpoint({ POST: logout });
export const onMe = endpoint({ GET: meGet, PATCH: mePatch, DELETE: meDelete });
export const onMeRecovery = endpoint({ POST: newRecovery });
export const onMeExport = endpoint({ GET: meExport });
export const onMeCredentials = endpoint({ DELETE: credDelete });
export const onSignup = endpoint({ POST: pwSignup });
export const onPassword = endpoint({ POST: pwLogin });
export const onForgot = endpoint({ POST: pwForgot });
export const onReset = endpoint({ POST: pwReset });
export const onMePassword = endpoint({ POST: mePassword });
export const onVerify = endpoint({ POST: emailVerify });
export const onMeVerify = endpoint({ POST: meVerifyAgain });
export const onMeEmail = endpoint({ POST: meEmail });
export const onSync = endpoint({ GET: syncGet, PUT: syncPut });
export { getSession, requireSession, readJson, limit, fail, rateKey, ipOf }; // used by functions/api/atc.js
export const _test = { deviceLabel, hashToken, LIMITS, NAMESPACES, unb64u, rateKey, maybeCleanup, cleanupNow, CLEANUP_EVERY, AI_KEEP_DAYS };
