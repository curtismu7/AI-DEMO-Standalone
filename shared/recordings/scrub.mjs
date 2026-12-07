// recordings (shared, vendored byte for byte; pin recordings.sha256): turn a Real run's raw hops into a recording Mock can replay.
// Spec: docs/specs/2026-12-07-recorded-real-runs.md (criterion 30, owner decisions 1-6; "Scrub model: allowlist"). Server only; no dependencies.
//
// Allowlist, fail closed (owner, 2026-12-07): a recording shows the shape of a Real run, not its raw values. Each field is kept only when a fixed
// rule for its key allows it (verdicts, kinds, status codes, claim and scope names, token types, counts, times, tool names, cast values); every
// JWT is re-issued with allow-listed claims, kid "recorded" and an invalid signature; ids get stable placeholders; everything else takes the
// made-up run's value at the same place, or a placeholder. Then findLeaks, the second layer (the old denylist rules), checks the result: if
// anything real-looking is left, scrubRun throws a ScrubError with the reason and returns nothing.
// hop-detail's key sets, copied (recordings.test.mjs checks they still cover hop-detail's WRITE_ONLY and TOKEN_KEYS): this folder has no import.
const WRITE_ONLY_KEYS = new Set(['client_secret', 'password', 'secret', 'api_key', 'x_api_key', 'apikey', 'private_key', 'privatekey', 'code_verifier']);
const TOKEN_KEY_SET = new Set(['access_token', 'id_token', 'refresh_token', 'subject_token', 'actor_token', 'assertion', 'client_assertion', 'authorization', 'proxy_authorization', 'cookie', 'set_cookie', 'dpop', 'token', 'device_code', 'auth_req_id']);
export { WRITE_ONLY_KEYS, TOKEN_KEY_SET };

export const FORMAT = 'recording/1';
export const RECORDED_KID = 'recorded';
export const BAD_SIGNATURE = Buffer.from('recorded-not-valid').toString('base64url');
export const ALLOW_CLAIMS = Object.freeze(['iss', 'aud', 'scope', 'scp', 'act', 'may_act', 'client_id', 'azp', 'sub', 'exp', 'iat', 'nbf', 'auth_time', 'amr', 'acr', 'cnf', 'authorization_details', 'token_type']);
// Also kept: the claims the Tokens view explains and binds (shared/agent-run/tokenChain.js glossary and bindings), with placeholder values.
export const VIEW_CLAIMS = Object.freeze(['jti', 'ath', 'htm', 'htu', 'sid', 'nonce']);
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
const PLACEHOLDERS = new Set(['', '[redacted]', '[write-only]', '[redacted-jwt]', '[not kept]']);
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
const secretKey = (k) => WRITE_ONLY_KEYS.has(k) || TOKEN_KEY_SET.has(k) || (!NOT_SECRET_KEYS.has(k)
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

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---------- The allowlist (owner decision 2026-12-07: a recording shows the SHAPE of a Real run, not its raw values) ----------
// Every field is judged by its key and a fixed rule; what no rule allows takes the made-up (Mock) run's value at the same place, when the lab
// passes one (opts.mock), else a placeholder. The table, with the view that renders each kept field, is in the spec ("Scrub model: allowlist").
export const NOT_KEPT = '[not kept]';
export const REPLY_PLACEHOLDER = 'The agent answered here in the Real run. Its words are not kept in a recording.';
const HTTP_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);
const VERDICT_SET = new Set(['ok', 'deny', 'held', 'obligation', 'skip', 'error']);
const STAGE_SET = new Set(['pass', 'fail', 'skip']);
const JWT_ALG = /^(?:none|[HRPE]S(?:256|384|512)|EdDSA)$/;
const JWT_TYP = /^(?:JWT|JWS|at\+jwt|dpop\+jwt|id_token\+jwt|oauth-authz-req\+jwt|txn\+jwt|secevent\+jwt|logout\+jwt)$/i;
const digits = (s) => (s.match(/\d/g) || []).length;
// An object key or a kv key: an identifier, at most 4 digits, never a UUID, an email, a token or a long blob.
const keyOk = (k) => typeof k === 'string' && k.length <= 64 && /^[A-Za-z_$@][A-Za-z0-9_.:$@#+-]*$/.test(k) && digits(k) <= 4 && !UUID_ONE.test(k) && !k.includes('eyJ') && !(k.includes('@') && k.includes('.'));
// A header name: letters, digits and hyphens, words joined by hyphens (X-Agent-Access-Key, Content-Type), at most 2 digits.
const headerName = (k) => typeof k === 'string' && k.length <= 64 && /^[A-Za-z]+(?:-[A-Za-z0-9]+)*$/.test(k) && digits(k) <= 2;
// A tool name: snake_case with at least one underscore (book_airline_flight), or one the run or the Mock run names as a tool.
const SNAKE = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/;
const ROUTE_WORD = /^(?:[A-Za-z]+(?:[-_.][A-Za-z]+)*|v\d{1,2}|\.well-known)$/;
const SCOPE_WORD = /^[A-Za-z][A-Za-z_.:-]*(?:\/[A-Za-z_.:-]+)*$/;
const ENUM_UPPER = /^[A-Z][A-Z_]{1,30}$/;
const ENUM_SNAKE = /^[a-z]+(?:_[a-z]+){0,5}$/;
const GRANT = /^(?:urn:ietf:params:oauth:grant-type:[a-z_-]+|urn:openid:params:grant-type:ciba|authorization_code|client_credentials|refresh_token|password|implicit|device_code)$/;
const JSONRPC_METHOD = /^[a-z]+(?:[/._][A-Za-z]+){0,3}$/;
const MIME = /^[a-z]+\/[a-z0-9.+-]+(?:\s*;\s*charset=[A-Za-z0-9-]+)?$/i;
const FORM = /^[A-Za-z_][A-Za-z0-9_.-]{0,63}=[^&\s]*(?:&[A-Za-z_][A-Za-z0-9_.-]{0,63}=[^&\s]*)+$/;
const TYPE_WORD = /^[A-Za-z][A-Za-z_.:+/-]{0,63}$/;
// Keys whose string value is judged by a fixed rule (normalised: lower case, camelCase and - folded to _).
const VALUE_RULES = {
  verdict: (v) => VERDICT_SET.has(v),
  result: (v) => STAGE_SET.has(v) || VERDICT_SET.has(v),
  jsonrpc: (v) => v === '2.0',
  grant_type: (v) => GRANT.test(v),
  decision: (v) => ENUM_UPPER.test(v) || /^(?:permit|deny|allow|indeterminate|not_applicable)$/i.test(v),
  outcome: (v) => ENUM_UPPER.test(v) || /^(?:permit|deny|allow|indeterminate|not_applicable)$/i.test(v),
  status: (v) => ENUM_UPPER.test(v) || ENUM_SNAKE.test(v),
  error: (v) => ENUM_SNAKE.test(v),
  type: (v) => TYPE_WORD.test(v) && digits(v) <= 2,
  content_type: (v) => MIME.test(v),
  accept: (v) => MIME.test(v),
  amr: (v) => /^[a-z]{2,12}$/.test(v),
  alg: (v) => JWT_ALG.test(v),
  typ: (v) => JWT_TYP.test(v),
  htm: (v) => HTTP_METHODS.has(v),
};
const TOOL_KEYS = new Set(['tool', 'tool_name', 'name', 'action', 'actions', 'function']);
const SCOPE_KEYS = new Set(['scope', 'scp', 'scopes']);
const URL_KEYS = new Set(['url', 'uri', 'href', 'iss', 'aud', 'audience', 'resource', 'htu', 'location', 'locations', 'redirect_uri', 'endpoint', 'issuer']);
const urlKey = (k) => URL_KEYS.has(k) || /_(?:uri|url|endpoint)$/.test(k);
const ALLOW_ID_KEYS = new Set([...ID_KEYS, 'subject']);
// Numbers kept as they are: status codes, token counts, timings and step numbers. Every other number takes the Mock value, else 0.
const NUMBER_KEY = (k) => ['n', 'answers', 'status', 'status_code', 'code', 'expires_in', 'refresh_expires_in', 'retry_after', 'max_age', 'interval', 'jsonrpc'].includes(k)
  || COUNT_KEY.test(k) || TIME_KEYS.has(k) || /(?:^|_)(?:ms|duration|latency|elapsed)(?:_|$)/.test(k);
// Hop fields kept as they are, by rule; text fields come from the Mock run's hop of the same kind (else the kind's words, or nothing).
const HOP_TEXT = ['label', 'title', 'narrative', 'fact', 'note', 'answered_by'];
const secretPlaceholder = (k) => (TOKEN_KEY_SET.has(k) || /token|cookie|session|assertion|sid/.test(k) ? '[redacted]' : '[write-only]');
const codeWord = (v) => typeof v === 'boolean' || typeof v === 'number' || (typeof v === 'string' && /^[A-Za-z][A-Za-z_:-]{0,31}$/.test(v) && !LOOKS_PERSON.test(v));
const humanKind = (kind) => kind.replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());

function allowlistRecording(raw, opts, fake, startMs, startSec, knownTools, mock) {
  const castStr = new Set(castOf(opts).flatMap((c) => [c.name, c.email]).filter((s) => typeof s === 'string' && s));
  const extraClaims = new Set(opts.extraClaims || []);
  const allowClaims = new Set([...ALLOW_CLAIMS, ...VIEW_CLAIMS, ...extraClaims]);
  let traces = 0;
  const traceFake = new Map();
  const at = (root, path) => { let v = root; for (const p of path) { if (v == null || typeof v !== 'object') return undefined; v = v[p]; } return v; };
  const sameType = (m, v) => m !== undefined && m !== null && typeof m === typeof v && !Array.isArray(m) && typeof m !== 'object';

  const url = (s) => {
    let u;
    try { u = new URL(s); } catch { if (!s.startsWith('/')) return null; try { u = new URL(s, 'http://relative.invalid'); } catch { return null; } }
    if (!/^(?:https?|wss?|urn):?$/.test(u.protocol.replace(/:$/, '')) && !/^https?:$|^wss?:$/.test(u.protocol)) return null;
    const host = u.hostname;
    const keepHost = host === 'relative.invalid' || host === 'localhost' || host.endsWith('.example') || host.endsWith('.invalid') || host === AUTH_PLACEHOLDER;
    const h = keepHost ? host : hostIsReal(host, opts.realHosts) ? fake.host(host) : fake.host(host);
    const path = u.pathname.split('/').map((seg) => { const d = (() => { try { return decodeURIComponent(seg); } catch { return seg; } })(); if (seg === '' || (d.length <= 40 && ROUTE_WORD.test(d))) return d; return new RegExp(`^${UUID_ONE.source}$`, 'i').test(d) ? fakeId(d) : ':id'; }).join('/');
    const q = [...u.searchParams.keys()].filter((k) => keyOk(k)).map((k) => `${k}=[redacted]`);
    const bare = path === '/' && /^[a-z][a-z0-9+.-]*:\/\/[^/?#]*(?:[?#]|$)/i.test(s);
    const origin = host === 'relative.invalid' ? '' : `${u.protocol}//${h}${u.port && /^\d+$/.test(u.port) ? `:${u.port}` : ''}`;
    return `${origin}${bare ? '' : path}${q.length ? `?${[...new Set(q)].join('&')}` : ''}`;
  };
  const scopes = (v) => v.split(/\s+/).filter((w) => w && w.length <= 64 && SCOPE_WORD.test(w) && digits(w) <= 2 && !w.includes('@')).join(' ');
  const traceparent = (v) => {
    if (!traceFake.has(v)) { traces += 1; traceFake.set(v, `00-${String(traces).padStart(32, '0')}-${String(traces).padStart(16, '0')}-01`); }
    return traceFake.get(v);
  };
  const fakeId = (v) => (PLACEHOLDER_UUID.test(v) ? v : fake.uuid(UUID_ONE.test(v) ? v.toLowerCase() : v.trim()));

  // A JWT: header alg / typ, kid "recorded"; payload: allow-listed claim names only, each value by its claim rule.
  const claimValue = (k, v, depth) => {
    if (v == null || typeof v === 'boolean') return v;
    if (RECURSE_CLAIMS.has(k) && typeof v === 'object' && !Array.isArray(v)) return claimsOf(v, depth + 1);
    if (TIME_CLAIMS.has(k)) return typeof v === 'number' ? v - startSec : 0;
    if (k === 'cnf') return v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).filter((x) => ['jkt', 'x5t#S256'].includes(x)).map((x) => [x, 'recorded'])) : {};
    if (k === 'authorization_details') return Array.isArray(v) ? v.filter((d) => d && typeof d === 'object').map((d) => value(d, 'authorization_details', [], depth + 1)) : [];
    if (k === 'jti') return 'jti-recorded';
    if (k === 'ath' || k === 'nonce') return 'recorded';
    if (k === 'sid') return fake.session(String(v));
    // A lab's extraClaims: kept when the value is a flag, a number or a short code word (gold, tier_2), never free text or a name.
    if (extraClaims.has(k)) return codeWord(v) ? v : Array.isArray(v) ? v.filter(codeWord) : NOT_KEPT;
    return value(v, k, [], depth + 1);
  };
  const claimsOf = (payload, depth = 0) => {
    const out = {};
    if (!payload || typeof payload !== 'object' || depth > 10) return out;
    for (const [k, v] of Object.entries(payload)) if (allowClaims.has(k)) out[k] = claimValue(k, v, depth);
    return out;
  };
  const reissued = new Map();
  const tok = (t) => {
    if (!reissued.has(t)) {
      const d = decodeJwt(t);
      reissued.set(t, d ? encodeJwt({ alg: JWT_ALG.test(d.header.alg) ? d.header.alg : 'none', typ: JWT_TYP.test(String(d.header.typ)) ? d.header.typ : 'JWT', kid: RECORDED_KID }, claimsOf(d.payload)) : null);
    }
    return reissued.get(t);
  };

  // One leaf or subtree. k: the normalised key; path: where it sits in the hop (for the Mock value); mh: the Mock hop (or Mock params).
  function value(v, k, path, depth = 0, mh = null) {
    if (depth > 40) return NOT_KEPT;
    const fallback = (orig) => { const m = mh ? at(mh, path) : undefined; return sameType(m, orig) ? m : typeof orig === 'number' ? 0 : NOT_KEPT; };
    if (v == null || typeof v === 'boolean') return v;
    if (v instanceof RelTime) return v;
    // A secret-named key decides first, whatever the value's type (a key under an object, an array or a number is still a secret).
    if (SESSION_KEYS.has(k) && (typeof v === 'string' || typeof v === 'number')) return String(v).trim() ? fake.session(String(v)) : v;
    if (secretKey(k) && !shownValue(k, v) && !SESSION_KEYS.has(k)) {
      if (typeof v === 'string' && JWT_WHOLE.test(v.trim())) return tok(v.trim()) || '[redacted-jwt]';
      const bearer = typeof v === 'string' && /^(bearer|dpop)\s+(\S+)$/i.exec(v.trim());
      if (bearer && JWT_WHOLE.test(bearer[2])) return `${bearer[1]} ${tok(bearer[2]) || '[redacted-jwt]'}`;
      if (typeof v === 'string' && v === '') return v;
      return secretPlaceholder(k);
    }
    if (typeof v === 'number') {
      if (TIME_KEYS.has(k) && v > 1e11) return new RelTime(v - startMs);
      return NUMBER_KEY(k) && Number.isFinite(v) ? v : fallback(v);
    }
    if (Array.isArray(v)) {
      // Header lists: [name, value] tuples, or a flat name, value, name, value list under a header-ish key.
      const flat = /header|trailer/.test(k) && v.length >= 2 && v.length % 2 === 0 && v.every((x, i) => typeof x === 'string' && (i % 2 || headerName(x)));
      if (flat) return v.map((x, i) => (i % 2 ? value(x, norm(v[i - 1]), [...path, i], depth + 1, mh) : x));
      return v.map((x, i) => {
        if (Array.isArray(x) && x.length === 2 && typeof x[0] === 'string') return [headerName(x[0]) || keyOk(x[0]) ? x[0] : 'field', value(x[1], norm(x[0]), [...path, i, 1], depth + 1, mh)];
        return value(x, k, [...path, i], depth + 1, mh);
      });
    }
    if (typeof v === 'object') {
      // A pair: { name | key | k | header | field, value | val | v }: the name stays when it is a header or field name; the value is judged by it.
      const nf = ['name', 'key', 'k', 'header', 'field'].find((f) => typeof v[f] === 'string');
      const vf = ['value', 'val', 'v'].find((f) => Object.hasOwn(v, f));
      const out = {};
      let anon = 0;
      if (nf && vf) {
        for (const [kk, x] of Object.entries(v)) {
          if (kk === nf) out[kk] = headerName(x) || (keyOk(x) && SNAKE.test(x)) ? x : 'field';
          else if (kk === vf) out[kk] = value(x, norm(v[nf]), [...path, kk], depth + 1, mh);
          else out[keyOk(kk) ? kk : `key-${(anon += 1)}`] = value(x, norm(kk), [...path, kk], depth + 1, mh);
        }
        return out;
      }
      for (const [kk, x] of Object.entries(v)) out[keyOk(kk) ? kk : `key-${(anon += 1)}`] = value(x, norm(kk), [...path, kk], depth + 1, mh);
      return out;
    }
    if (typeof v !== 'string') return NOT_KEPT;
    const s = v.trim();
    if (!s) return v;
    // Tokens: re-issued (the Tokens view decodes them); any other credential is a placeholder.
    if (JWT_WHOLE.test(s)) return tok(s) || '[redacted-jwt]';
    const scheme = /^(Bearer|DPoP|Basic|ApiKey|SSWS|Token)\s+(\S+)$/i.exec(s);
    if (scheme) { const r = /^(bearer|dpop)$/i.test(scheme[1]) && JWT_WHOLE.test(scheme[2]) ? tok(scheme[2]) : null; return r ? `${scheme[1]} ${r}` : `${scheme[1]} ${/^basic$/i.test(scheme[1]) ? '[write-only]' : '[redacted]'}`; }
    if (s.length <= MAX_STRING && looksJson(s)) { try { return new JsonText(value(JSON.parse(s), k, path, depth + 1, null)); } catch { /* not JSON */ } }
    // A form body (grant_type=...&client_id=...): each value judged by its name, the names kept.
    if (FORM.test(s) && s.length <= MAX_STRING) {
      return s.split('&').map((pair) => {
        const i = pair.indexOf('=');
        const name = pair.slice(0, i);
        let raw2 = pair.slice(i + 1);
        try { raw2 = decodeURIComponent(raw2.replace(/\+/g, ' ')); } catch { /* keep as sent */ }
        const out = value(raw2, norm(name), [...path, name], depth + 1, null);
        const str = typeof out === 'string' ? out : String(out);
        return `${keyOk(name) ? name : 'field'}=${/^\[[a-z-]+\]$/.test(str) ? str : encodeURIComponent(str)}`;
      }).join('&');
    }
    if (castStr.has(s)) return v;
    if (VALUE_RULES[k] && VALUE_RULES[k](s)) return v;
    if ((TOKEN_TYPE_KEY.test(k) || k === 'token_type') && TOKEN_TYPE_VALUE.test(s)) return v;
    if (TOOL_KEYS.has(k) && (SNAKE.test(s) || knownTools.has(s))) return v;
    if (k === 'method' && (HTTP_METHODS.has(s) || JSONRPC_METHOD.test(s))) return v;
    if (SCOPE_KEYS.has(k)) { const w = scopes(s); if (w) return w; }
    if (k === 'traceparent') return traceparent(s);
    if (ALLOW_ID_KEYS.has(k)) return fakeId(s);
    if (urlKey(k)) { const u = url(s); if (u) return u; if (k === 'aud' || k === 'audience') return fakeId(s); }
    if (TIME_KEYS.has(k) && ISO.test(s)) return `+${Date.parse(s) - startMs}ms`;
    // A request line (POST /as/token HTTP/1.1 ...): its method and path only.
    const line = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+(\S+)/.exec(s);
    if (line && (k === '' || k === 'request' || k === 'text' || k === 'line')) { const u = url(line[2]); return `${line[1]} ${u || '/:id'}`; }
    return fallback(v);
  }

  const mockHops = Array.isArray(mock?.hops) ? mock.hops.filter((h) => h && typeof h === 'object') : [];
  const used = new Set();
  const mockFor = (kind) => { const i = mockHops.findIndex((h, j) => !used.has(j) && h.kind === kind); if (i < 0) return null; used.add(i); return mockHops[i]; };
  const hop = (h, i) => {
    if (!h || typeof h !== 'object') return { n: i + 1, kind: 'step' };
    const kind = typeof h.kind === 'string' && /^[a-z][a-z0-9-]{0,48}$/.test(h.kind) ? h.kind : 'step';
    const mh = mockFor(kind);
    const out = { n: Number.isInteger(h.n) ? h.n : i + 1, kind };
    for (const f of ['from', 'to']) { const v = h[f]; out[f] = typeof v === 'string' && /^[a-z][a-z0-9_-]{0,40}$/i.test(v) && digits(v) <= 2 ? v : typeof mh?.[f] === 'string' ? mh[f] : 'unknown'; }
    if (VERDICT_SET.has(h.verdict)) out.verdict = h.verdict;
    if (typeof h.mock === 'boolean') out.mock = h.mock;
    if (h.basis === 'inferred') out.basis = 'inferred';
    if (Number.isInteger(h.answers)) out.answers = h.answers;
    if (typeof h.tool === 'string' && (SNAKE.test(h.tool) || knownTools.has(h.tool))) out.tool = h.tool;
    if (typeof h.traceparent === 'string') out.traceparent = traceparent(h.traceparent);
    for (const [k, v] of Object.entries(h)) if (TIME_KEYS.has(norm(k)) && (typeof v === 'number' || (typeof v === 'string' && ISO.test(v)))) out[k] = value(v, norm(k), [k], 1);
    for (const f of HOP_TEXT) { const key = f === 'answered_by' ? 'answeredBy' : f; if (h[key] !== undefined && typeof mh?.[key] === 'string') out[key] = mh[key]; }
    if (!out.label && !out.title) out.label = humanKind(kind);
    if (h.spec !== undefined && mh?.spec && typeof mh.spec === 'object') out.spec = mh.spec;
    if (Array.isArray(h.stages)) out.stages = h.stages.filter((st) => st && typeof st === 'object').map((st, j) => {
      const ms = Array.isArray(mh?.stages) ? mh.stages[j] : null;
      const o = { name: typeof ms?.name === 'string' ? ms.name : `Stage ${j + 1}`, result: STAGE_SET.has(st.result) ? st.result : 'skip' };
      if (st.note !== undefined && typeof ms?.note === 'string') o.note = ms.note;
      return o;
    });
    if (h.decision && typeof h.decision === 'object') {
      const d = h.decision;
      out.decision = { outcome: typeof d.outcome === 'string' && VALUE_RULES.outcome(d.outcome) ? d.outcome : NOT_KEPT };
      if (d.by !== undefined) out.decision.by = typeof mh?.decision?.by === 'string' ? mh.decision.by : NOT_KEPT;
      if (Array.isArray(d.reasons)) out.decision.reasons = Array.isArray(mh?.decision?.reasons) ? mh.decision.reasons.filter((r) => typeof r === 'string') : [];
    }
    if (Array.isArray(h.kv)) {
      const mkv = new Map(Array.isArray(mh?.kv) ? mh.kv.filter((r) => Array.isArray(r) && r.length === 2).map(([a, b]) => [a, b]) : []);
      out.kv = h.kv.filter((r) => Array.isArray(r) && r.length === 2).map(([a, b]) => {
        const key = keyOk(String(a)) ? String(a) : 'field';
        return [key, value(b, norm(key), ['__kv'], 1, { __kv: mkv.get(key) })];
      });
    }
    if (h.claimDiff && typeof h.claimDiff === 'object') {
      const cd = h.claimDiff;
      out.claimDiff = {};
      for (const side of ['before', 'after']) if (cd[side] && typeof cd[side] === 'object') out.claimDiff[side] = claimsOf(cd[side]);
      if (Array.isArray(cd.changed)) out.claimDiff.changed = cd.changed.filter((c) => typeof c === 'string' && allowClaims.has(c));
    }
    for (const part of ['request', 'response']) if (h[part] !== undefined) out[part] = value(h[part], part === 'request' && typeof h[part] === 'string' ? 'request' : '', [part], 1, mh);
    return out;
  };

  const mockParams = mock?.params && typeof mock.params === 'object' ? mock.params : {};
  const params = {};
  if (raw.params && typeof raw.params === 'object') {
    for (const [k, v] of Object.entries(raw.params)) {
      if (!keyOk(k)) continue;
      // A param is kept only when it equals the Mock run's (so the replay match key is the Mock's) or a cast value; else a placeholder.
      params[k] = JSON.stringify(v) === JSON.stringify(mockParams[k]) || (typeof v === 'string' && castStr.has(v)) ? v : typeof v === 'number' ? 0 : NOT_KEPT;
    }
  }
  return {
    hops: (raw.hops || []).map(hop),
    params,
    reply: raw.reply == null ? null : typeof mock?.reply === 'string' && mock.reply.trim() ? mock.reply : REPLY_PLACEHOLDER,
    outcome: typeof raw.outcome === 'string' && VALUE_RULES.outcome(raw.outcome) ? raw.outcome : null,
  };
}

/**
 * Scrub a raw Real run into a recording.
 * raw:  { useCase, params, hops, reply, outcome, startedAt (ms), labVersion, inFlight? }
 * opts: { cast: [{ name, email }], realHosts: [host], extraClaims: [claim], forbidden: [string], now: () => Date,
 *         mock: the made-up run for the same use case ({ hops, reply, params }) or (useCase, params) => that run }
 * Returns { format, useCase, params, recordedAt, labVersion, outcome, times, relTimes, hops, reply }; throws ScrubError when it cannot clean the run.
 * The allowlist does the scrubbing (allowlistRun); findLeaks then checks the result, the second layer, and refuses on anything it finds.
 */
export function scrubRun(raw, opts = {}) {
  const recording = allowlistRun(raw, opts);
  // Fail closed on names too: a real name the run held must not survive anywhere (cast names and their parts are not real).
  const names = new Set(opts.names || []);
  collectNames({ hops: raw.hops, reply: raw.reply, params: raw.params }, names, '', 0, new Set());
  const castParts = new Set(castOf(opts).flatMap((c) => (typeof c.name === 'string' ? [c.name.trim(), ...c.name.trim().split(/\s+/)] : [])));
  const survivors = [...names].filter((n) => n.length >= 3 && !castParts.has(n));
  const leaks = findLeaks(recording, { ...opts, names: survivors });
  if (leaks.length) throw new ScrubError(`capture refused: ${leaks.join('; ')}`);
  return recording;
}

/** The allowlist alone (no second-layer check): the recording scrubRun would return. Exported so tests can show what it keeps. */
export function allowlistRun(raw, opts = {}) {
  if (!raw || typeof raw !== 'object') throw new ScrubError('no run to record');
  if (raw.inFlight) throw new ScrubError('the run is still in flight: record it when it has finished');
  if (!raw.useCase) throw new ScrubError('the run has no use case');
  if (!hasRealHosts(opts.realHosts)) throw new ScrubError(`capture refused: ${NO_REAL_HOSTS}`);
  let size = 0;
  try { size = JSON.stringify({ hops: raw.hops, reply: raw.reply, params: raw.params }).length; } catch { throw new ScrubError('capture refused: the run cannot be read as JSON'); }
  if (size > MAX_RUN_BYTES) throw new ScrubError(`capture refused: the run is too large to record (${Math.ceil(size / 1024)} KB, max ${MAX_RUN_BYTES / 1024} KB)`);
  const fake = makeFaker(opts);
  const times = (raw.hops || []).flatMap((h) => Object.entries(h || {}).filter(([k, v]) => TIME_KEYS.has(norm(k)) && (typeof v === 'number' || ISO.test(String(v)))).map(([, v]) => (typeof v === 'number' ? v : Date.parse(v))));
  const startMs = Number.isFinite(raw.startedAt) ? raw.startedAt : times.length ? Math.min(...times) : Date.now();
  const startSec = Math.floor(startMs / 1000);
  let mock = null;
  try { mock = typeof opts.mock === 'function' ? opts.mock(raw.useCase, raw.params) : opts.mock; } catch { mock = null; }
  if (!mock || typeof mock !== 'object') mock = null;
  const knownTools = new Set([...(raw.hops || []), ...(mock?.hops || [])].map((h) => h && h.tool).filter((t) => typeof t === 'string' && /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(t) && digits(t) <= 2));
  const kept = allowlistRecording(raw, opts, fake, startMs, startSec, knownTools, mock);
  const recording = {
    format: FORMAT,
    useCase: String(raw.useCase),
    params: kept.params,
    recordedAt: (opts.now ? opts.now() : new Date()).toISOString().slice(0, 10),
    labVersion: String(raw.labVersion ?? ''),
    outcome: kept.outcome,
    times: 'relative',
    relTimes: [],
    hops: kept.hops,
    reply: kept.reply,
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
    if (k && WRITE_ONLY_KEYS.has(k) && !(v == null || v === '' || v === '[write-only]')) found.add(`${where}: a secret under a secret-named key (credential)`);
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
  const allow = new Set([...ALLOW_CLAIMS, ...VIEW_CLAIMS, ...(opts.extraClaims || [])]);
  for (const t of JSON.stringify(recording).match(JWT_IN_TEXT) || []) {
    const d = decodeJwt(t);
    if (!d || !isReissued(t)) continue;
    const bad = (p) => Object.keys(p).some((k) => !allow.has(k) || (RECURSE_CLAIMS.has(k) && p[k] && typeof p[k] === 'object' && bad(p[k])));
    if (bad(d.payload)) found.add('recording: a re-issued token holds a claim outside the allow-list');
    visit(d.payload, 'token payload', 0, '', true);
  }
  return [...found];
}
