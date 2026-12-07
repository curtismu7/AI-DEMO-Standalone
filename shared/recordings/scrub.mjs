// recordings (shared, vendored byte for byte; pin recordings.sha256): turn a Real run's raw hops into a recording Mock can replay.
// Spec: docs/specs/2026-12-07-recorded-real-runs.md (criterion 30, owner decisions 1-6). Server only; no dependencies beyond hop-detail.
// Vendor shared/hop-detail/hopDetail.mjs beside this folder (server/src/hop-detail/), as the import below expects.
//
// Allow-list, fail closed: every JWT is re-issued with allow-listed claims, kid "recorded" and an invalid signature; every identifier gets one
// stable fake; times are stored relative to the run's start; `redact` (tokens: 'redact') runs on the rest. If anything real-looking is left,
// scrubRun throws a ScrubError with the reason and returns nothing.
import { redact } from '../hop-detail/hopDetail.mjs';

export const FORMAT = 'recording/1';
export const RECORDED_KID = 'recorded';
export const BAD_SIGNATURE = Buffer.from('recorded-not-valid').toString('base64url');
export const ALLOW_CLAIMS = Object.freeze(['iss', 'aud', 'scope', 'scp', 'act', 'may_act', 'client_id', 'azp', 'sub', 'exp', 'iat', 'nbf', 'auth_time', 'amr', 'acr', 'cnf', 'authorization_details', 'token_type']);
const RECURSE_CLAIMS = new Set(['act', 'may_act']);
const TIME_CLAIMS = new Set(['exp', 'iat', 'nbf', 'auth_time']);
export const DEFAULT_CAST = Object.freeze([{ name: 'Alex Morgan', email: 'alex.morgan@example.com' }]);
export const AUTH_PLACEHOLDER = 'auth.pingone.example';
export const GATEWAY_PLACEHOLDER = 'gateway.example';
// Hosts that are always Real: PingOne and Ping Identity domains. A lab adds its own (gateway, MCP, API hosts) with realHosts.
const REAL_HOST_PATTERNS = [/(^|\.)pingone\.(com|eu|ca|asia|com\.au|sg)$/i, /(^|\.)pingidentity\.(com|cloud|eu)$/i, /(^|\.)ping-eng\.com$/i];

const JWT_IN_TEXT = /eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*/g;
const JWT_WHOLE = /^eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*$/;
const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
const PLACEHOLDER_UUID = /^00000000-0000-4000-8000-\d{12}$/;
const UUID_ONE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+\b/g;
const IPV4 = /\b(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b/g;
const HOSTNAME = /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}\b/gi;
const B64_BLOB = /[A-Za-z0-9+/_-]{24,}={0,2}/g;
const SAFE_IP = (ip) => ip === '127.0.0.1' || ip === '0.0.0.0' || ip.startsWith('192.0.2.');
// Keys whose string value is a person's name, or a session or device identifier (compared lower case, - and camelCase folded to _).
const NAME_KEYS = new Set(['name', 'given_name', 'family_name', 'preferred_username', 'username', 'user_name', 'display_name', 'full_name', 'nickname', 'first_name', 'last_name']);
const SESSION_KEYS = new Set(['sid', 'session', 'session_id', 'sessionid', 'x_session_id', 'session_token_id', 'device_id', 'device_name', 'deviceid', 'device']);
// Time fields of a hop: epoch ms numbers or ISO strings, stored relative to the run's start.
const TIME_KEYS = new Set(['at', 't', 'ts', 'time', 'timestamp', 'started_at', 'ended_at', 'start', 'end', 'sent_at', 'received_at']);
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const norm = (k) => String(k).replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase().replace(/-/g, '_');

export class ScrubError extends Error {
  constructor(message) { super(message); this.name = 'ScrubError'; }
}

export const isPlaceholderUuid = (s) => PLACEHOLDER_UUID.test(s);
const b64json = (seg) => { try { const v = JSON.parse(Buffer.from(seg, 'base64url').toString('utf8')); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; } };
const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

/** Decode a JWT's header and payload (no verification), or null. */
export function decodeJwt(token) {
  const [h, p, s] = String(token).split('.');
  const header = b64json(h || '');
  const payload = b64json(p || '');
  return header && payload ? { header, payload, signature: s || '' } : null;
}

/** A token this scrubber issued: kid "recorded" and the invalid signature. */
export function isReissued(token) {
  const d = decodeJwt(token);
  return Boolean(d && d.header.kid === RECORDED_KID && d.signature === BAD_SIGNATURE);
}

export function encodeJwt(header, payload) {
  return `${enc(header)}.${enc(payload)}.${BAD_SIGNATURE}`;
}

const castOf = (opts) => (Array.isArray(opts.cast) && opts.cast.length ? opts.cast : DEFAULT_CAST);
const castEmails = (cast) => new Set(cast.map((c) => String(c.email).toLowerCase()));
const isCastEmail = (email, set) => {
  const e = email.toLowerCase();
  if (set.has(e)) return true;
  const m = /^([^+@]+)\+\d+(@.+)$/.exec(e); // an extra fake for the same persona: emma.hartley+2@pingair.example
  return Boolean(m && set.has(`${m[1]}${m[2]}`));
};
const hostIsReal = (host, realHosts = []) => {
  const h = String(host).toLowerCase();
  if (h === AUTH_PLACEHOLDER || h.endsWith('.example') || h.endsWith('.invalid') || h === 'localhost') return false;
  return REAL_HOST_PATTERNS.some((re) => re.test(h)) || realHosts.some((r) => { const x = String(r).toLowerCase(); return h === x || h.endsWith(`.${x}`); });
};

/** One stable fake per real value, for the whole run. */
function makeFaker(opts) {
  const cast = castOf(opts);
  const maps = { uuid: new Map(), email: new Map(), name: new Map(), host: new Map(), ip: new Map(), session: new Map() };
  const next = (m, make) => (v) => { if (!m.has(v)) m.set(v, make(m.size + 1)); return m.get(v); };
  const persona = (n) => cast[(n - 1) % cast.length];
  const emailFake = (n) => {
    const c = persona(n);
    if (n <= cast.length) return c.email;
    const [local, domain] = String(c.email).split('@');
    return `${local}+${Math.ceil(n / cast.length)}@${domain}`;
  };
  let gateways = 0;
  const f = {
    uuid: next(maps.uuid, (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`),
    email: next(maps.email, emailFake),
    name: next(maps.name, (n) => persona(n).name),
    ip: next(maps.ip, (n) => `192.0.2.${n}`),
    session: next(maps.session, (n) => `session-${n}`),
    host: (h) => {
      const k = h.toLowerCase();
      if (!maps.host.has(k)) maps.host.set(k, REAL_HOST_PATTERNS.some((re) => re.test(k)) ? AUTH_PLACEHOLDER : (gateways += 1) === 1 ? GATEWAY_PLACEHOLDER : `gateway-${gateways}.example`);
      return maps.host.get(k);
    },
    maps,
  };
  return f;
}

// Collect the person names a run holds (name keys and name claims, also inside tokens), so they are replaced in free text too.
function collectNames(value, out, key = '', depth = 0) {
  if (depth > 40 || value == null) return;
  if (typeof value === 'string') {
    if (NAME_KEYS.has(norm(key)) && value.trim() && !value.includes('@')) out.add(value.trim());
    for (const t of value.match(JWT_IN_TEXT) || []) { const d = decodeJwt(t); if (d) collectNames(d.payload, out, '', depth + 1); }
    const s = value.trim();
    if ((s.startsWith('{') && s.endsWith('}')) || (s.startsWith('[') && s.endsWith(']'))) { try { collectNames(JSON.parse(s), out, '', depth + 1); } catch { /* text */ } }
    return;
  }
  if (Array.isArray(value)) { for (const v of value) { if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string') collectNames(v[1], out, v[0], depth + 1); else collectNames(v, out, '', depth + 1); } return; }
  if (typeof value === 'object') for (const [k, v] of Object.entries(value)) collectNames(v, out, k, depth + 1);
}

// Names: full names first; each part of a full name maps to the same part of its persona, so "Dana" follows "Dana Whitfield".
function nameTable(names, fake) {
  const table = new Map();
  const list = [...names].sort((a, b) => b.split(/\s+/).length - a.split(/\s+/).length || b.length - a.length);
  for (const n of list) {
    if (table.has(n)) continue;
    const persona = fake.name(n);
    table.set(n, persona);
    const real = n.split(/\s+/);
    const fakeParts = persona.split(/\s+/);
    if (real.length > 1) real.forEach((part, i) => { if (part.length > 1 && !table.has(part)) table.set(part, fakeParts[Math.min(i, fakeParts.length - 1)]); });
  }
  return [...table.entries()].sort((a, b) => b[0].length - a[0].length);
}
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Scrub a raw Real run into a recording.
 * raw:  { useCase, params, hops, reply, outcome, startedAt (ms), labVersion, inFlight? }
 * opts: { cast: [{ name, email }], realHosts: [host], extraClaims: [claim], forbidden: [string], now: () => Date }
 * Returns { format, useCase, params, recordedAt, labVersion, outcome, times, hops, reply }; throws ScrubError when it cannot clean the run.
 */
export function scrubRun(raw, opts = {}) {
  if (!raw || typeof raw !== 'object') throw new ScrubError('no run to record');
  if (raw.inFlight) throw new ScrubError('the run is still in flight: record it when it has finished');
  if (!raw.useCase) throw new ScrubError('the run has no use case');
  const fake = makeFaker(opts);
  const allow = new Set([...ALLOW_CLAIMS, ...(opts.extraClaims || [])]);
  const times = (raw.hops || []).flatMap((h) => Object.entries(h || {}).filter(([k, v]) => TIME_KEYS.has(norm(k)) && (typeof v === 'number' || ISO.test(String(v)))).map(([, v]) => (typeof v === 'number' ? v : Date.parse(v))));
  const startMs = Number.isFinite(raw.startedAt) ? raw.startedAt : times.length ? Math.min(...times) : Date.now();
  const startSec = Math.floor(startMs / 1000);
  const names = new Set(opts.names || []);
  collectNames({ hops: raw.hops, reply: raw.reply }, names);
  const nameSwaps = nameTable(names, fake);

  // Identifiers in free text: emails, UUIDs, Real hosts, IPv4 addresses, then known names.
  const text = (s) => {
    let out = s.replace(EMAIL, (e) => (isCastEmail(e, castEmails(castOf(opts))) ? e : fake.email(e.toLowerCase())));
    out = out.replace(UUID, (u) => (PLACEHOLDER_UUID.test(u) ? u : fake.uuid(u.toLowerCase())));
    out = out.replace(HOSTNAME, (h) => (hostIsReal(h, opts.realHosts) ? fake.host(h) : h));
    out = out.replace(IPV4, (ip) => (SAFE_IP(ip) ? ip : fake.ip(ip)));
    for (const [real, f] of nameSwaps) out = out.replace(new RegExp(`(?<![A-Za-z])${escapeRe(real)}(?![A-Za-z])`, 'g'), f);
    return out;
  };

  const claims = (payload, depth) => {
    const out = {};
    for (const [k, v] of Object.entries(payload)) {
      if (!allow.has(k)) continue;
      if (RECURSE_CLAIMS.has(k) && v && typeof v === 'object' && !Array.isArray(v)) out[k] = claims(v, depth + 1);
      else if (TIME_CLAIMS.has(k) && typeof v === 'number') out[k] = v - startSec;
      else out[k] = walk(v, k, depth + 1);
    }
    return out;
  };
  const reissue = (token) => {
    const d = decodeJwt(token);
    if (!d) return null;
    const header = { alg: d.header.alg || 'none', typ: d.header.typ || 'JWT', kid: RECORDED_KID };
    return encodeJwt(header, claims(d.payload, 0));
  };
  const reissued = new Map();
  const tok = (t) => { if (!reissued.has(t)) reissued.set(t, reissue(t)); return reissued.get(t); };

  function walk(value, key = '', depth = 0) {
    if (depth > 40) return '[too deep]';
    const k = norm(key);
    if (typeof value === 'number') return TIME_KEYS.has(k) && value > 1e11 ? value - startMs : value;
    if (typeof value !== 'string') {
      if (Array.isArray(value)) return value.map((v) => (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' ? [v[0], walk(v[1], v[0], depth + 1)] : walk(v, '', depth + 1)));
      if (value && typeof value === 'object') { const o = {}; for (const [kk, v] of Object.entries(value)) o[kk] = walk(v, kk, depth + 1); return o; }
      return value;
    }
    if (TIME_KEYS.has(k) && ISO.test(value)) return `+${Date.parse(value) - startMs}ms`;
    if (NAME_KEYS.has(k) && value.trim() && !value.includes('@')) return text(value);
    if (SESSION_KEYS.has(k) && value.trim()) return fake.session(value);
    if (JWT_WHOLE.test(value)) { const r = tok(value); return r || '[redacted-jwt]'; }
    const auth = /^(bearer|dpop)\s+(\S+)$/i.exec(value);
    if (auth && JWT_WHOLE.test(auth[2])) { const r = tok(auth[2]); return r ? `${auth[1]} ${r}` : `${auth[1]} [redacted-jwt]`; }
    const s = value.trim();
    if ((s.startsWith('{') && s.endsWith('}')) || (s.startsWith('[') && s.endsWith(']'))) {
      try { return JSON.stringify(walk(JSON.parse(s), key, depth + 1)); } catch { /* not JSON: treat as text */ }
    }
    // Free text: re-issue embedded tokens (kept aside so redact does not hide them), fake identifiers, then redact the rest.
    const kept = [];
    let out = value.replace(JWT_IN_TEXT, (t) => { const r = tok(t); if (!r) return t; kept.push(r); return `\u0000RT${kept.length - 1}\u0000`; });
    out = text(out);
    out = redact(out, key, 'redact');
    return typeof out === 'string' ? out.replace(/\u0000RT(\d+)\u0000/g, (m, i) => kept[Number(i)]) : out;
  }

  const recording = {
    format: FORMAT,
    useCase: String(raw.useCase),
    params: raw.params && typeof raw.params === 'object' ? walk(raw.params, 'params') : {},
    recordedAt: (opts.now ? opts.now() : new Date()).toISOString().slice(0, 10),
    labVersion: String(raw.labVersion ?? ''),
    outcome: raw.outcome ?? null,
    times: 'relative',
    hops: (raw.hops || []).map((h) => walk(h)),
    reply: typeof raw.reply === 'string' ? walk(raw.reply, 'reply') : raw.reply ?? null,
  };
  const leaks = findLeaks(recording, opts);
  if (leaks.length) throw new ScrubError(`capture refused: ${leaks.join('; ')}`);
  return recording;
}

/**
 * Everything in a recording that the scrubber should have removed. [] when clean. Shared by scrubRun (fail closed), replay and check-recordings.
 * Never echoes a forbidden string or a real value it found: only what kind of thing, and where.
 */
export function findLeaks(recording, opts = {}) {
  const found = new Set();
  const cast = castEmails(castOf(opts));
  // A key is named in a message only when it is plainly a field name, never a value that leaked into a key.
  const safeKey = (k) => (/^[A-Za-z_][A-Za-z0-9_-]{0,39}$/.test(k) && !k.includes('eyJ') && !UUID_ONE.test(k) ? k : '[key]');
  const scanText = (s, where, depth = 0, leaks = found) => {
    for (const t of s.match(JWT_IN_TEXT) || []) if (!isReissued(t)) leaks.add(`${where}: a token that was not re-issued`);
    const bare = s.replace(JWT_IN_TEXT, '');
    if (bare.includes('eyJ')) leaks.add(`${where}: an eyJ string left after scrubbing`);
    for (const u of s.match(UUID) || []) if (!PLACEHOLDER_UUID.test(u)) leaks.add(`${where}: a UUID that is not a placeholder`);
    for (const e of s.match(EMAIL) || []) if (!isCastEmail(e, cast)) leaks.add(`${where}: an email outside the cast`);
    for (const h of s.match(HOSTNAME) || []) if (hostIsReal(h, opts.realHosts)) leaks.add(`${where}: a Real host`);
    for (const ip of s.match(IPV4) || []) if (!SAFE_IP(ip)) leaks.add(`${where}: an IP address that is not a placeholder`);
    if (depth < 2) {
      // A base64 blob that decodes to text is scanned too: a token or an id inside it would otherwise slip through.
      for (const blob of bare.match(B64_BLOB) || []) {
        const dec = Buffer.from(blob.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
        if (!/^[\x09\x0a\x0d\x20-\x7e]{8,}$/.test(dec)) continue; // not text
        const inner = new Set();
        scanText(dec, where, depth + 1, inner);
        if (inner.size || dec.includes('eyJ')) leaks.add(`${where}: an encoded blob holds a token or an identifier`);
      }
    }
    const hits = (opts.forbidden || []).filter((f) => f && s.includes(f)).length;
    if (hits) leaks.add(`${where}: forbidden string (${hits} hit${hits > 1 ? 's' : ''})`);
  };
  const visit = (v, where, depth = 0) => {
    if (depth > 60) return;
    if (typeof v === 'string') { scanText(v, where); return; }
    if (Array.isArray(v)) { v.forEach((x, i) => visit(x, `${where}[${i}]`, depth + 1)); return; }
    if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { scanText(k, `${where}.${safeKey(k)} (key)`); visit(x, `${where}.${safeKey(k)}`, depth + 1); }
  };
  visit(recording, 'recording');
  // Re-issued tokens: the payload must hold allow-listed claims only.
  const allow = new Set([...ALLOW_CLAIMS, ...(opts.extraClaims || [])]);
  for (const t of JSON.stringify(recording).match(JWT_IN_TEXT) || []) {
    const d = decodeJwt(t);
    if (!d || !isReissued(t)) continue;
    const bad = (p) => Object.keys(p).some((k) => !allow.has(k) || (RECURSE_CLAIMS.has(k) && p[k] && typeof p[k] === 'object' && bad(p[k])));
    if (bad(d.payload)) found.add('recording: a re-issued token holds a claim outside the allow-list');
    visit(d.payload, 'token payload');
  }
  return [...found];
}
