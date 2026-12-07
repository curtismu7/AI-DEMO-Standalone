// recordings (shared, vendored byte for byte; pin recordings.sha256): turn a Real run's raw hops into a recording Mock can replay.
// Spec: docs/specs/2026-12-07-recorded-real-runs.md (criterion 30, owner decisions 1-6). Server only; no dependencies beyond hop-detail.
// Vendor shared/hop-detail/hopDetail.mjs beside this folder (server/src/hop-detail/), as the import below expects.
//
// Allow-list, fail closed: every JWT is re-issued with allow-listed claims, kid "recorded" and an invalid signature; every identifier gets one
// stable fake; times are stored relative to the run's start; `redact` (tokens: 'redact') runs on the rest. If anything real-looking is left,
// scrubRun throws a ScrubError with the reason and returns nothing.
import { redact, WRITE_ONLY, TOKEN_KEYS } from '../hop-detail/hopDetail.mjs';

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
const REAL_HOST_PATTERNS = [/(^|\.)pingone\.(com|eu|ca|asia|com\.au|sg)$/i, /(^|\.)pingidentity\.(com|cloud|eu)$/i, /(^|\.)ping-eng\.com$/i, /(^|\.)ping-devops\.com$/i, /(^|\.)procyon\.ai$/i];

// Starts only where a run of token characters starts, so a long run (eyJeyJ...) is read once, not once per position.
const JWT_IN_TEXT = /(?<![A-Za-z0-9_-])eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*/g;
const JWT_WHOLE = /^eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*$/;
const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
const PLACEHOLDER_UUID = /^00000000-0000-4000-8000-\d{12}$/;
const UUID_ONE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const IPV4 = /\b(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b/g;
// Emails and hosts are found word by word (linear): the text is split on characters outside [A-Za-z0-9.@%+_-], and each word, its edges
// trimmed, is tested with anchored patterns. A word over 253 characters (the longest host name) that holds a . or an @ cannot be judged.
const WORD = /[A-Za-z0-9.@%+_-]+/g;
const MAX_WORD = 253;
const EMAIL_ONE = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63})+$/;
const HOST_ONE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const EDGE = new Set(['.', '_', '%', '+', '-', '@']);
const trimEdges = (w) => { let a = 0; let b = w.length; while (a < b && EDGE.has(w[a])) a += 1; while (b > a && EDGE.has(w[b - 1])) b -= 1; return [a, b]; };
const tooLongWord = (core) => core.length > MAX_WORD && (core.includes('.') || core.includes('@'));
// Host candidates inside a word: the word split on @ _ % +, edges trimmed.
const hostsIn = (core) => core.split(/[@_%+]/).map((p) => { const [a, b] = trimEdges(p); return p.slice(a, b); }).filter((p) => p.includes('.') && HOST_ONE.test(p));
// Size caps: one string over 32 KB is not scanned (a leak in a recording, dropped from a raw run); a raw run over 256 KB is not recorded.
export const MAX_STRING = 32 * 1024;
export const MAX_RUN_BYTES = 256 * 1024;
const omitted = (n) => `[omitted: ${Math.ceil(n / 1024)} KB of text]`;
const looksJson = (t) => (t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'));const B64_BLOB = /[A-Za-z0-9+/_-]{24,}={0,2}/g;
const SAFE_IP = (ip) => ip === '127.0.0.1' || ip === '0.0.0.0' || ip.startsWith('192.0.2.');
// Keys whose string value is a person's name, or a session or device identifier (compared lower case, - and camelCase folded to _).
// Bare `name` is not here: an MCP tool, a header or a product has a name too. It is a person's name only inside an identity context (IDENTITY_KEYS).
const NAME_KEYS = new Set(['given_name', 'family_name', 'preferred_username', 'username', 'user_name', 'display_name', 'full_name', 'nickname', 'first_name', 'last_name',
  'user', 'customer', 'passenger', 'traveller', 'traveler', 'holder', 'account_holder']);
// Objects that describe a person: their `name` is a person's name (token claims count as one too).
const IDENTITY_KEYS = new Set(['user', 'users', 'customer', 'customers', 'profile', 'person', 'people', 'passenger', 'passengers', 'traveller', 'traveler', 'travellers', 'travelers',
  'holder', 'account_holder', 'owner', 'member', 'members', 'contact', 'contacts', 'userinfo', 'user_info', 'identity', 'me', 'employee', 'patient', 'customer_profile']);
// When a bare `name` is a person's name (owner of the rule: round 4 review B2):
//   1. inside a person object (IDENTITY_KEYS) or token claims;
//   2. in an object that also has a person field (PERSON_SIBLINGS: sub, email, user_id, username, given_name, ...);
//   3. in an object with an `id`, or under tool-call arguments (ARG_KEYS), when the value looks like a person's name (2-4 capitalised words).
// Otherwise it is a thing's name (an MCP tool, a header, a fare) and stays. Also person names: *_name under a person prefix (customer_name,
// passenger_name, ...) and the parts of a PingOne name object (name.formatted, name.given, name.family).
const PERSON_PREFIX = new Set([...IDENTITY_KEYS, 'cardholder', 'card_holder', 'guest', 'buyer', 'recipient', 'beneficiary', 'payee', 'payer']);
const PNAME_PARTS = new Set(['formatted', 'given', 'family', 'middle', 'given_name', 'family_name', 'middle_name']);
const PERSON_SIBLINGS = new Set(['sub', 'email', 'email_address', 'user_id', 'userid', 'username', 'preferred_username', 'given_name', 'family_name', 'phone', 'phone_number']);
const ARG_KEYS = new Set(['arguments', 'args', 'input', 'tool_input']);
const LOOKS_PERSON = /^\p{Lu}\p{Ll}+(?:[ '\u2019-]\p{Lu}\p{Ll}+){1,3}$/u;
const personKey = (k, ctx) => NAME_KEYS.has(k) || (k.endsWith('_name') && PERSON_PREFIX.has(k.slice(0, -5))) || (k === 'name' && ctx === true) || (ctx === 'pname' && PNAME_PARTS.has(k));
// The context an object gives its fields: true (its `name` is a person's), 'pname' (it is a name object), or false.
function childCtx(obj, key, ctx) {
  const k = norm(key);
  if (k === 'name') return 'pname';
  if (IDENTITY_KEYS.has(k) || (ctx === true && key === '')) return true;
  if (typeof obj.name === 'string') {
    const ks = Object.keys(obj).map(norm);
    if (ks.some((x) => PERSON_SIBLINGS.has(x))) return true;
    if ((ks.includes('id') || ARG_KEYS.has(k)) && LOOKS_PERSON.test(obj.name.trim())) return true;
  }
  return false;
}
// Keys whose string value is an identifier: every non-placeholder value gets a stable placeholder UUID (one per value, in text too).
const ID_KEYS = new Set(['sub', 'client_id', 'azp', 'user_id', 'userid', 'uid']);
// A Node rawHeaders-style flat array: name, value, name, value.
// Also a flat string array under any headers key (headers: ['x-api-key', '...']).
const RAW_HEADER_KEYS = new Set(['raw_headers', 'raw_trailers', 'headers', 'request_headers', 'response_headers', 'trailers']);
// A pair: HAR { name, value }, Postman { key, value }, either with `val`, or a split credential { type: 'Bearer', value }. The value is judged by
// the name (as if it were the key); the name field itself is a header or field name, never a secret.
const PAIR_TYPES = /^(bearer|basic|dpop|apikey|api_key|token|oauth2|digest)$/i;
const pairOf = (v) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const vf = Object.hasOwn(v, 'value') ? 'value' : Object.hasOwn(v, 'val') ? 'val' : null;
  if (!vf) return null;
  if (typeof v.name === 'string') return { nf: 'name', vf, as: v.name };
  if (typeof v.key === 'string') return { nf: 'key', vf, as: v.key };
  if (typeof v.type === 'string' && PAIR_TYPES.test(v.type)) return { nf: 'type', vf, as: 'bearer_token' };
  return null;
};
// Key names that hold a credential (the run-observability masker's key rule), beyond hop-detail's WRITE_ONLY and TOKEN_KEYS.
// access/agent/subscription keys: the Privilege agent key (X-Agent-Access-Key, accessKey, agentKey) and an APIM gateway key (Ocp-Apim-Subscription-Key).
const SECRET_KEY = /(secret|token|password|passwd|authorization|api[-_]?key|private[-_]?key|access[-_]?key|agent[-_]?key|subscription[-_]?key|credential|cookie|assertion|code_verifier|session[-_]?id|jsessionid|phpsessid)/i;
const NOT_SECRET_KEYS = new Set(['token_endpoint', 'token_endpoint_auth_method', 'authorization_details', 'authorization_endpoint']);
// Shown by key AND value (the Tokens view, the model-gateway labs need them): a *token_type that is a token-type URN or Bearer / DPoP / N_A,
// and a token count (*_tokens, tokens, token_count) that holds only numbers. Anything else under those keys is a secret like any token field.
const TOKEN_TYPE_KEY = /(^|_)token_type$/;
const TOKEN_TYPE_VALUE = /^(?:urn:ietf:params:oauth:token-type:\w+|Bearer|DPoP|N_A)$/i;
const COUNT_KEY = /(^|_)tokens(_|$)|^token_count$/;
const allNumbers = (v, d = 0) => typeof v === 'number' || (d < 4 && v != null && typeof v === 'object' && Object.values(v).every((x) => allNumbers(x, d + 1)));
const shownValue = (k, v) => (TOKEN_TYPE_KEY.test(k) && (v == null || (typeof v === 'string' && TOKEN_TYPE_VALUE.test(v)))) || (COUNT_KEY.test(k) && allNumbers(v));
const PLACEHOLDERS = new Set(['', '[redacted]', '[write-only]', '[redacted-jwt]']);
const SESSION_KEYS = new Set(['sid', 'session', 'session_id', 'sessionid', 'x_session_id', 'session_token_id', 'device_id', 'device_name', 'deviceid', 'device']);
// Time fields of a hop: epoch ms numbers or ISO strings, stored relative to the run's start.
const TIME_KEYS = new Set(['at', 't', 'ts', 'time', 'timestamp', 'started_at', 'ended_at', 'start', 'end', 'sent_at', 'received_at']);
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const norm = (k) => String(k).replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase().replace(/-/g, '_');

// Credentials in free text. The same patterns as the run-observability masker (shared/run-observability/runObservability.js MASK_RULES,
// credential rules; recordings.test.mjs R3 feeds each of its samples to both), plus x-goog-api-key and Google API keys. Each rule's replacement
// leaves an already-scrubbed value alone, so findLeaks can ask "would scrubbing change this?" and the answer is the leak.
const CRED_WORDS = '(?:token|expired|invalid|missing|required|authentication|authorization|authenticate|credentials?|scheme|realm|failed|error|denied|refused)';
// Quoted values are bounded (2 KB) so an unterminated quote is not read to the end of the text at every match; an unterminated one falls back to its first word.
const VALUE = '\\[(?:redacted|redacted-jwt|write-only)\\]|"(?:[^"\\\\]|\\\\.){0,2048}"|\'(?:[^\'\\\\]|\\\\.){0,2048}\'|["\']?[^\\s,;&"\'}\\]]+';
const SEP = '(["\')\\]]*\\s*[:=]\\s*)';
// One word list for secret-named keys (secretKey) and secret-named values in text (STRONG).
const SECRET_WORDS = ['client_secret', 'client_assertion', 'secret_key', 'private_key', 'api_key', 'password', 'passwd', 'passphrase', 'passcode', 'pwd', 'secret', 'assertion',
  'code_verifier', 'session_id', 'sessionid', 'jsessionid', 'phpsessid', 'x_amz_security_token', 'x_goog_api_key', 'access_key', 'agent_key', 'subscription_key', 'access_token', 'refresh_token', 'id_token', 'subject_token',
  'actor_token', 'auth_token', 'bearer_token', 'csrf_token', 'mfa_code', 'otp_code', 'otp', 'totp', 'pin'];
const STRONG = `(?:${SECRET_WORDS.map((w) => w.replace(/_/g, '[_-]?')).join('|')}|connect\\.sid)`;
// A key is secret when, with _ and - removed, it holds a long word (passWord -> pass_word -> password), or when one of its _ segments is a short word
// (pwd, otp, pin: whole segments only, so spinner and opinion are not secrets).
const compact = (k) => k.replace(/[_-]/g, '');
const SECRET_LONG = SECRET_WORDS.map(compact).filter((w) => w.length >= 6);
// key and signature (x_amz_signature, ...) are secret as a key segment only, never as a word in text: "key": "x-api-key" in a JSON body is a pair.
const SECRET_SHORT = new Set([...SECRET_WORDS.filter((w) => compact(w).length < 6), 'key', 'signature']);
const WEAK = '(?:token|pass|sid|session)';
const MARK = /^\u0000RT\d+\u0000$/;
const unq = (v) => String(v).replace(/^["']|["']$/g, '').trim();
const safeValue = (v) => { const t = pctDecode(unq(v)); return PLACEHOLDERS.has(t) || MARK.test(t) || /^session-\d+$/.test(t) || /^(?:Bearer|DPoP|Basic)(?:\s+(?:\[redacted(?:-jwt)?\]|\[write-only\]|\u0000RT\d+\u0000))?$/i.test(t); };
const hide = (v) => (/^["']/.test(v) ? `${v[0]}[redacted]${v[0]}` : '[redacted]');
const CRED_RULES = [
  ['a credential header', /\b(authorization|proxy-authorization|cookie|set-cookie|x-api-key|x-amz-security-token|x-auth-token|x-csrf-token|x-goog-api-key|x-agent-access-key|x-agent-key|x-access-key|ocp-apim-subscription-key)(["']?\s*[:=]\s*["']?)([^\r\n"']*)/gi, (m, n, sep, v) => (safeValue(v) ? m : `${n}${sep}[redacted]`)],
  ['a bearer token', new RegExp(`\\b(Bearer|DPoP|ApiKey)\\s+(?!${CRED_WORDS}\\b)[A-Za-z0-9._~+/=-]{6,}`, 'gi'), '$1 [redacted]'],
  ['basic credentials', new RegExp(`\\bBasic\\s+(?!${CRED_WORDS}\\b)[A-Za-z0-9+/]{8,}={0,2}(?![A-Za-z0-9+/=])`, 'gi'), 'Basic [write-only]'],
  ['an API key', /\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{8,}/g, '[redacted]'],
  ['an API key', /\bsk-[A-Za-z0-9_-]{8,}/g, '[redacted]'],
  ['an API key', /\bxox[abprs]-[A-Za-z0-9-]{8,}/g, '[redacted]'],
  ['an API key', /\bgh[pousr]_[A-Za-z0-9]{20,}/g, '[redacted]'],
  ['an API key', /\bAKIA[0-9A-Z]{16}\b/g, '[redacted]'],
  ['an API key', /\bAIza[0-9A-Za-z_-]{30,}/g, '[redacted]'],
  ['a secret-named value', new RegExp(`(["']?)(?<![A-Za-z0-9])(${STRONG})(?![A-Za-z0-9])${SEP}(${VALUE})`, 'gi'), (m, q, n, sep, v) => (safeValue(v) ? m : `${q}${n}${sep}${hide(v)}`)],
  ['a secret-named value', new RegExp(`(["']?)(?<![A-Za-z0-9])(${WEAK})(?![A-Za-z0-9])${SEP}(${VALUE})`, 'gi'), (m, q, n, sep, v) => (safeValue(v) ? m : `${q}${n}${sep}${hide(v)}`)],
  ['a secret query parameter', /([?&;](?:key|sig|signature|x-amz-signature|x-goog-signature|x-amz-credential)=)([^&#\s"']+)/gi, (m, pfx, v) => (safeValue(v) ? m : `${pfx}[redacted]`)],
  ['a secret-named value', /("(?:token|pass|sid|session)"\s*:\s*)("(?:[^"\\]|\\.){0,2048}")/gi, (m, pfx, v) => (safeValue(v) ? m : `${pfx}"[redacted]"`)],
];
const scrubCreds = (s) => CRED_RULES.reduce((out, [, re, r]) => out.replace(re, r), s);
// Percent-encoded runs (login_hint=dana%40corp.example): decoded, scrubbed and re-encoded; scanned decoded too.
// One pass over runs of URL characters (linear: a quantified %XX pattern backtracks quadratically on long text); only runs holding a %XX count.
const PCT_RUN = /[A-Za-z0-9._~!*'()+%-]+/g;
const PCT = /%[0-9A-Fa-f]{2}/;
// Decoded until it stops changing (at most 5 rounds): %252540 is an @ encoded three times.
const pctDecode = (m) => {
  let out = m;
  for (let i = 0; i < 5 && PCT.test(out); i += 1) {
    let next;
    try { next = decodeURIComponent(out); } catch { break; }
    if (next === out) break;
    out = next;
  }
  return out;
};
// Base64 blobs that decode to UTF-8 text (any script, no control characters) are scanned too.
const UTF8 = new TextDecoder('utf-8', { fatal: true });
const blobText = (blob) => { try { const t = UTF8.decode(Buffer.from(blob.replace(/-/g, '+').replace(/_/g, '/'), 'base64')); return /^[^\x00-\x08\x0b\x0c\x0e-\x1f\x7f�]{8,}$/u.test(t) ? t : ''; } catch { return ''; } };
const secretKey = (k) => WRITE_ONLY.has(k) || TOKEN_KEYS.has(k) || (!NOT_SECRET_KEYS.has(k)
  && (SECRET_KEY.test(k) || SECRET_LONG.some((w) => compact(k).includes(w)) || k.split('_').some((seg) => SECRET_SHORT.has(seg))));

/** True when a lab lists at least one Real host of its own. Without one, a recording could keep the lab's gateway or API host. */
export const hasRealHosts = (hosts) => Array.isArray(hosts) && hosts.some((h) => String(h).trim());
export const NO_REAL_HOSTS = 'realHosts is empty: list the hosts this lab calls in Real (its gateway and API hosts) in recordings.config.json';

// A hop time the scrubber rebased to the run's start. In a JSON body it is written as its number; elsewhere settle() writes the number and
// lists its JSON pointer in recording.relTimes, so replay shifts exactly those (never a small offset or epoch seconds it left alone).
class RelTime { constructor(ms) { this.ms = ms; } toJSON() { return this.ms; } }
// A JSON-string body, walked: settle() writes it back as a string and lists its times as <pointer to the string>#<pointer inside it>.
class JsonText { constructor(v) { this.v = v; } toJSON() { return JSON.stringify(this.v); } }
const ptrKey = (k) => String(k).replace(/~/g, '~0').replace(/\//g, '~1');
export { ptrKey };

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
// Also collect the non-UUID identifiers under id keys (sub "cmuir", client_id "ai-demo-client") for the same reason.
function collectNames(value, out, key = '', depth = 0, ids = new Set(), ctx = false) {
  if (depth > 40 || value == null) return;
  if (typeof value === 'string') {
    const k = norm(key);
    if (personKey(k, ctx) && value.trim() && !value.includes('@')) out.add(value.trim());
    if (ID_KEYS.has(k) && value.trim().length >= 3 && !UUID_ONE.test(value) && !PLACEHOLDER_UUID.test(value)) ids.add(value.trim());
    for (const t of value.match(JWT_IN_TEXT) || []) { const d = decodeJwt(t); if (d) collectNames(d.payload, out, '', depth + 1, ids, true); }
    const s = value.trim();
    if ((s.startsWith('{') && s.endsWith('}')) || (s.startsWith('[') && s.endsWith(']'))) { try { collectNames(JSON.parse(s), out, key, depth + 1, ids, ctx); } catch { /* text */ } }
    return;
  }
  if (Array.isArray(value)) { for (const v of value) { if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string') collectNames(v[1], out, v[0], depth + 1, ids); else collectNames(v, out, v && typeof v === 'object' ? key : '', depth + 1, ids, ctx); } return; }
  if (typeof value === 'object') { const inner = childCtx(value, key, ctx); for (const [k, v] of Object.entries(value)) collectNames(v, out, k, depth + 1, ids, inner); }
}

// Find (or swap) many literal strings in one pass per text, each bounded by characters outside `boundary` (linear in the text, whatever
// the number of strings): candidates are looked up by the word they start with, longest first. findWords(list) -> (text) => true if any is present;
// swapWords([[real, fake]]) -> (text) => text with each swapped.
function indexWords(pairs, word) {
  const first = new RegExp(`^${word.source}`);
  const byFirst = new Map();
  const odd = [];
  for (const p of pairs) { const m = first.exec(p[0]); if (!m) { odd.push(p); continue; } if (!byFirst.has(m[0])) byFirst.set(m[0], []); byFirst.get(m[0]).push(p); }
  for (const l of byFirst.values()) l.sort((a, b) => b[0].length - a[0].length);
  return { byFirst, odd };
}
function swapWords(pairs, word, boundary) {
  const { byFirst, odd } = indexWords(pairs, word);
  const wordG = new RegExp(word.source, 'g');
  return (s) => {
    let out = '';
    let last = 0;
    if (byFirst.size) {
      wordG.lastIndex = 0;
      let m;
      while ((m = wordG.exec(s))) {
        const list = byFirst.get(m[0]);
        if (!list) continue;
        const hit = list.find(([real]) => s.startsWith(real, m.index) && !boundary.test(s[m.index + real.length] || ''));
        if (!hit) continue;
        out += s.slice(last, m.index) + (typeof hit[1] === 'function' ? hit[1](hit[0]) : hit[1]);
        last = m.index + hit[0].length;
        wordG.lastIndex = last;
      }
    }
    out += s.slice(last);
    // A string that does not start with a word character (rare): one bounded pattern each.
    for (const [real, f] of odd) out = out.replace(new RegExp(`(?<!${boundary.source})${escapeRe(real)}(?!${boundary.source})`, 'g'), () => (typeof f === 'function' ? f(real) : f));
    return out;
  };
}
function findWords(list, word, boundary) {
  if (!list.length) return () => false;
  const swap = swapWords(list.map((n) => [n, '\u0000']), word, boundary);
  return (s) => swap(s) !== s;
}

// Names: full names first; each part of a full name maps to the same part of its persona, so "Dana" follows "Dana Whitfield".
// Cast names come first and map to themselves: a persona the lab's Mock already uses (in params, too) is never swapped for another one.
function nameTable(names, fake, cast = []) {
  const table = new Map();
  for (const c of cast) if (c && typeof c.name === 'string' && c.name.trim()) table.set(c.name.trim(), c.name.trim());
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
  if (!hasRealHosts(opts.realHosts)) throw new ScrubError(`capture refused: ${NO_REAL_HOSTS}`);
  let size = 0;
  try { size = JSON.stringify({ hops: raw.hops, reply: raw.reply, params: raw.params }).length; } catch { throw new ScrubError('capture refused: the run cannot be read as JSON'); }
  if (size > MAX_RUN_BYTES) throw new ScrubError(`capture refused: the run is too large to record (${Math.ceil(size / 1024)} KB, max ${MAX_RUN_BYTES / 1024} KB)`);
  const fake = makeFaker(opts);
  const allow = new Set([...ALLOW_CLAIMS, ...(opts.extraClaims || [])]);
  const times = (raw.hops || []).flatMap((h) => Object.entries(h || {}).filter(([k, v]) => TIME_KEYS.has(norm(k)) && (typeof v === 'number' || ISO.test(String(v)))).map(([, v]) => (typeof v === 'number' ? v : Date.parse(v))));
  const startMs = Number.isFinite(raw.startedAt) ? raw.startedAt : times.length ? Math.min(...times) : Date.now();
  const startSec = Math.floor(startMs / 1000);
  const names = new Set(opts.names || []);
  const ids = new Set();
  collectNames({ hops: raw.hops, reply: raw.reply, params: raw.params }, names, '', 0, ids);
  const nameSwaps = nameTable(names, fake, castOf(opts));
  const idList = [...ids].sort((a, b) => b.length - a.length);
  const fakeId = (v) => (PLACEHOLDER_UUID.test(v) ? v : fake.uuid(UUID_ONE.test(v) ? v.toLowerCase() : v.trim()));
  // One pass per string for all ids and all names (fakes still handed out lazily, in order of first use).
  const swapIds = swapWords(idList.map((id) => [id, fakeId]), /[A-Za-z0-9_-]+/, /[A-Za-z0-9_-]/);
  const swapNames = swapWords(nameSwaps, /[A-Za-z]+/, /[A-Za-z]/);
  const castMail = castEmails(castOf(opts));

  // Identifiers in free text: percent-encoded runs first (decoded, scrubbed, re-encoded), then emails, UUIDs, Real hosts, IPv4 addresses,
  // known ids, known names, and credentials.
  const plain = (s) => {
    let out = s.replace(WORD, (w) => {
      const [a, b] = trimEdges(w);
      const core = w.slice(a, b);
      if (tooLongWord(core)) return `${w.slice(0, a)}[omitted: a long word]${w.slice(b)}`;
      if (core.includes('@') && EMAIL_ONE.test(core)) return isCastEmail(core, castMail) ? w : `${w.slice(0, a)}${fake.email(core.toLowerCase())}${w.slice(b)}`;
      let mid = core;
      for (const h of hostsIn(core)) if (hostIsReal(h, opts.realHosts)) mid = mid.split(h).join(fake.host(h));
      return mid === core ? w : `${w.slice(0, a)}${mid}${w.slice(b)}`;
    });
    out = out.replace(UUID, (u) => (PLACEHOLDER_UUID.test(u) ? u : fake.uuid(u.toLowerCase())));
    out = out.replace(IPV4, (ip) => (SAFE_IP(ip) ? ip : fake.ip(ip)));
    out = swapNames(swapIds(out));
    return scrubCreds(out);
  };
  const text = (s) => plain(s.replace(PCT_RUN, (m) => { const d = pctDecode(m); if (d === m) return m; const o = plain(d); return o === d ? m : encodeURIComponent(o); }));

  const claims = (payload, depth) => {
    const out = {};
    for (const [k, v] of Object.entries(payload)) {
      if (!allow.has(k)) continue;
      if (RECURSE_CLAIMS.has(k) && v && typeof v === 'object' && !Array.isArray(v)) out[k] = claims(v, depth + 1);
      else if (TIME_CLAIMS.has(k) && typeof v === 'number') out[k] = v - startSec;
      else out[k] = walk(v, k, depth + 1, true);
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

  // ctx: the value sits in an object that describes a person (a user object, token claims), so its `name` is a person's name.
  function walk(value, key = '', depth = 0, ctx = false) {
    if (depth > 40) return '[too deep]';
    const k = norm(key);
    // The key decides first, whatever the value's type: a secret under an object, an array or a number is still a secret.
    if (WRITE_ONLY.has(k)) return value == null || value === '' ? value : '[write-only]';
    if (SESSION_KEYS.has(k) && (typeof value === 'string' || typeof value === 'number') && String(value).trim()) return fake.session(String(value));
    if (secretKey(k) && !shownValue(k, value)) {
      if (value == null || value === '' || typeof value === 'boolean') return value; // a flag cannot hold a credential
      if (typeof value === 'string' && JWT_WHOLE.test(value)) { const r = tok(value); return r || '[redacted-jwt]'; }
      const bearer = typeof value === 'string' && /^(bearer|dpop)\s+(\S+)$/i.exec(value);
      if (bearer && JWT_WHOLE.test(bearer[2])) { const r = tok(bearer[2]); return r ? `${bearer[1]} ${r}` : `${bearer[1]} [redacted-jwt]`; }
      if (k === 'authorization' || k === 'proxy_authorization') return redact(value, key, 'redact');
      return TOKEN_KEYS.has(k) || /token|cookie|session|assertion|sid/.test(k) ? '[redacted]' : '[write-only]';
    }
    if (ID_KEYS.has(k) && typeof value === 'string' && value.trim() && !JWT_WHOLE.test(value)) return fakeId(value);
    if (RAW_HEADER_KEYS.has(k) && Array.isArray(value) && value.length % 2 === 0 && value.every((x) => typeof x === 'string')) {
      return value.map((v, i) => (i % 2 === 0 ? v : walk(v, value[i - 1], depth + 1)));
    }
    if (typeof value === 'number') return TIME_KEYS.has(k) && value > 1e11 ? new RelTime(value - startMs) : value;
    if (typeof value !== 'string') {
      if (Array.isArray(value)) return value.map((v) => (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' ? [v[0], walk(v[1], v[0], depth + 1)] : walk(v, v && typeof v === 'object' ? key : '', depth + 1, ctx)));
      if (value && typeof value === 'object') {
        const inner = childCtx(value, key, ctx);
        const o = {};
        const pair = pairOf(value);
        for (const [kk, v] of Object.entries(value)) o[kk] = pair && kk === pair.nf ? walk(v, '', depth + 1) : pair && kk === pair.vf ? walk(v, pair.as, depth + 1, inner) : walk(v, kk, depth + 1, inner);
        return o;
      }
      return value;
    }
    if (TIME_KEYS.has(k) && ISO.test(value)) return `+${Date.parse(value) - startMs}ms`;
    if (value.length > MAX_STRING && !looksJson(value.trim())) return omitted(value.length);
    if (personKey(k, ctx) && value.trim() && !value.includes('@')) return text(value);
    if (SESSION_KEYS.has(k) && value.trim()) return fake.session(value);
    if (JWT_WHOLE.test(value)) { const r = tok(value); return r || '[redacted-jwt]'; }
    const auth = /^(bearer|dpop)\s+(\S+)$/i.exec(value);
    if (auth && JWT_WHOLE.test(auth[2])) { const r = tok(auth[2]); return r ? `${auth[1]} ${r}` : `${auth[1]} [redacted-jwt]`; }
    const s = value.trim();
    if ((s.startsWith('{') && s.endsWith('}')) || (s.startsWith('[') && s.endsWith(']'))) {
      try { return new JsonText(walk(JSON.parse(s), key, depth + 1, ctx)); } catch { /* not JSON: treat as text */ }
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
    relTimes: [],
    hops: (raw.hops || []).map((h) => walk(h)),
    reply: typeof raw.reply === 'string' ? walk(raw.reply, 'reply') : raw.reply ?? null,
  };
  const settle = (v, ptr) => {
    if (v instanceof RelTime) { recording.relTimes.push(ptr); return v.ms; }
    if (v instanceof JsonText) return JSON.stringify(settle(v.v, `${ptr}#`));
    if (Array.isArray(v)) return v.map((x, i) => settle(x, `${ptr}/${i}`));
    if (v && typeof v === 'object') { for (const kk of Object.keys(v)) v[kk] = settle(v[kk], `${ptr}/${ptrKey(kk)}`); return v; }
    return v;
  };
  recording.hops = settle(recording.hops, '/hops');
  recording.params = settle(recording.params, '/params');
  recording.reply = settle(recording.reply, '/reply');
  // Fail closed on names too: a real name the scrubber collected must not survive anywhere (cast names and their parts are not real).
  const castParts = new Set(castOf(opts).flatMap((c) => (typeof c.name === 'string' ? [c.name.trim(), ...c.name.trim().split(/\s+/)] : [])));
  const survivors = [...names].filter((n) => n.length >= 3 && !castParts.has(n));
  const leaks = findLeaks(recording, { ...opts, names: survivors });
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
  // Names: a string under a person key must be a cast name, a part of one, or a cast email; a name in opts.names must not appear at all.
  const castNames = new Set(castOf(opts).flatMap((c) => (typeof c.name === 'string' ? [c.name.trim(), ...c.name.trim().split(/\s+/)] : [])));
  const castName = (v) => castNames.has(v.trim()) || isCastEmail(v.trim(), cast) || PLACEHOLDERS.has(v.trim()) || v.startsWith('[omitted');
  const realNames = findWords((opts.names || []).filter((n) => typeof n === 'string' && n.trim().length >= 3).map((n) => n.trim()), /[A-Za-z]+/, /[A-Za-z]/);
  // A key is named in a message only when it is plainly a field name, never a value that leaked into a key.
  const safeKey = (k) => (/^[A-Za-z_][A-Za-z0-9_-]{0,39}$/.test(k) && !k.includes('eyJ') && !UUID_ONE.test(k) ? k : '[key]');
  const scanText = (s, where, depth = 0, leaks = found) => {
    if (s.length > MAX_STRING) { leaks.add(`${where}: a value too long to scan (${Math.ceil(s.length / 1024)} KB, max ${MAX_STRING / 1024} KB)`); return; }
    for (const t of s.match(JWT_IN_TEXT) || []) if (!isReissued(t)) leaks.add(`${where}: a token that was not re-issued`);
    const bare = s.replace(JWT_IN_TEXT, '');
    if (bare.includes('eyJ')) leaks.add(`${where}: an eyJ string left after scrubbing`);
    for (const u of s.match(UUID) || []) if (!PLACEHOLDER_UUID.test(u)) leaks.add(`${where}: a UUID that is not a placeholder`);
    for (const w of bare.match(WORD) || []) {
      const [a, b] = trimEdges(w);
      const core = w.slice(a, b);
      if (tooLongWord(core)) { leaks.add(`${where}: a word too long to scan`); continue; }
      if (core.includes('@') && EMAIL_ONE.test(core) && !isCastEmail(core, cast)) leaks.add(`${where}: an email outside the cast`);
      for (const h of hostsIn(core)) if (hostIsReal(h, opts.realHosts)) leaks.add(`${where}: a Real host`);
    }
    for (const ip of s.match(IPV4) || []) if (!SAFE_IP(ip)) leaks.add(`${where}: an IP address that is not a placeholder`);
    for (const [kind, re, r] of CRED_RULES) if (bare.replace(re, r) !== bare) leaks.add(`${where}: ${kind} (credential)`);
    if (depth < 2) {
      // Percent-encoded text is scanned decoded as well.
      for (const m of bare.match(PCT_RUN) || []) { const d = pctDecode(m); if (d !== m) scanText(d, where, depth + 1, leaks); }
      // A base64 blob that decodes to text is scanned too: a token or an id inside it would otherwise slip through.
      for (const blob of bare.match(B64_BLOB) || []) {
        const dec = blobText(blob);
        if (!dec) continue;
        const inner = new Set();
        scanText(dec, where, depth + 1, inner);
        if (inner.size || dec.includes('eyJ')) leaks.add(`${where}: an encoded blob holds a token or an identifier`);
      }
    }
    const hits = (opts.forbidden || []).filter((f) => f && s.includes(f)).length;
    if (hits) leaks.add(`${where}: forbidden string (${hits} hit${hits > 1 ? 's' : ''})`);
  };
  // What a secret-named key may hold after scrubbing.
  const scrubbedSecret = (v, k) => v == null || typeof v === 'boolean' || (typeof v === 'string' && (PLACEHOLDERS.has(v) || isReissued(v) || safeValue(v.replace(JWT_IN_TEXT, (t) => (isReissued(t) ? '\u0000RT0\u0000' : t)))
    || (SESSION_KEYS.has(k) && /^session-\d+$/.test(v))));
  const visit = (v, where, depth = 0, k = '', ctx = false) => {
    if (depth > 60) return;
    if (typeof v === 'string' && k && personKey(k, ctx) && !castName(v)) found.add(`${where}: a person name outside the cast`);
    if (typeof v === 'string' && realNames(v)) found.add(`${where}: a person name the scrubber collected survives`);
    if (k && WRITE_ONLY.has(k) && !(v == null || v === '' || v === '[write-only]')) found.add(`${where}: a secret under a secret-named key (credential)`);
    // Strings and numbers only, as the scrubber: a session object ({ status }) or a flag (sid: true) is walked like any other value.
    else if (k && SESSION_KEYS.has(k) && (typeof v === 'string' || typeof v === 'number') && v !== '' && !/^session-\d+$/.test(String(v))) found.add(`${where}: a session id that is not a placeholder (credential)`);
    else if (k && !SESSION_KEYS.has(k) && secretKey(k) && !shownValue(k, v) && !scrubbedSecret(v, k)) found.add(`${where}: a secret under a secret-named key (credential)`);
    if (k && ID_KEYS.has(k) && typeof v === 'string' && v.trim() && !PLACEHOLDER_UUID.test(v)) found.add(`${where}: an identifier that is not a placeholder (${k})`);
    if (typeof v === 'string') {
      if (v.length > MAX_STRING && looksJson(v.trim())) { try { visit(JSON.parse(v), where, depth + 1, k); return; } catch { /* not JSON: too long */ } }
      scanText(v, where);
      return;
    }
    if (typeof v === 'number') return;
    if (Array.isArray(v)) {
      const flat = RAW_HEADER_KEYS.has(k) && v.length % 2 === 0 && v.every((x) => typeof x === 'string');
      v.forEach((x, i) => visit(x, `${where}[${i}]`, depth + 1, flat && i % 2 ? norm(v[i - 1]) : x && typeof x === 'object' && !Array.isArray(x) ? k : '', ctx));
      if (!flat) v.forEach((x, i) => { if (Array.isArray(x) && x.length === 2 && typeof x[0] === 'string') visit(x[1], `${where}[${i}][1]`, depth + 1, norm(x[0])); });
      return;
    }
    if (v && typeof v === 'object') {
      const inner = childCtx(v, k, ctx);
      const pair = pairOf(v);
      for (const [kk, x] of Object.entries(v)) {
        scanText(kk, `${where}.${safeKey(kk)} (key)`);
        visit(x, `${where}.${safeKey(kk)}`, depth + 1, pair && kk === pair.nf ? '' : pair && kk === pair.vf ? norm(pair.as) : norm(kk), inner);
      }
    }
  };
  visit(recording, 'recording');
  // Re-issued tokens: the payload must hold allow-listed claims only.
  const allow = new Set([...ALLOW_CLAIMS, ...(opts.extraClaims || [])]);
  for (const t of JSON.stringify(recording).match(JWT_IN_TEXT) || []) {
    const d = decodeJwt(t);
    if (!d || !isReissued(t)) continue;
    const bad = (p) => Object.keys(p).some((k) => !allow.has(k) || (RECURSE_CLAIMS.has(k) && p[k] && typeof p[k] === 'object' && bad(p[k])));
    if (bad(d.payload)) found.add('recording: a re-issued token holds a claim outside the allow-list');
    visit(d.payload, 'token payload', 0, '', true);
  }
  return [...found];
}
