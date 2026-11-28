"""Small PingOne API helper for the Privilege environment rebuild.

Never prints secrets. Credentials come from env-style files in ~/.config/demo-kit (mode 600).
State (ids only, no secrets) is kept in ../state.json so every step can be re-run safely.
"""
import base64, json, os, re, sys, urllib.error, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
STATE = os.path.join(os.path.dirname(HERE), "state.json")
ORG_CREDS = os.path.expanduser("~/.config/demo-kit/provisioning.json")
# Env var overrides the target environment's worker creds file (2026-11-24 move: privilege-env-5bfb4e12.env).
# P1_NEW_ENV_CREDS is the canonical name; PRIV_ENV_CREDS is accepted as the older alias.
CREDS_OVERRIDE = os.environ.get("P1_NEW_ENV_CREDS") or os.environ.get("PRIV_ENV_CREDS")
NEW_ENV_CREDS = os.path.expanduser(CREDS_OVERRIDE or "~/.config/demo-kit/pingid-privilege-env.env")
TLD = "com"  # NA region


def load_env_file(path):
    d = {}
    for line in open(path):
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            d[k] = v.strip().strip('"').strip("'")
    return d


def token(env_id, client_id, secret):
    auth = base64.b64encode(f"{client_id}:{secret}".encode()).decode()
    req = urllib.request.Request(
        f"https://auth.pingone.{TLD}/{env_id}/as/token",
        data=b"grant_type=client_credentials",
        headers={"Authorization": "Basic " + auth, "Content-Type": "application/x-www-form-urlencoded"},
    )
    return json.load(urllib.request.urlopen(req))["access_token"]


ORG_ADMIN_CREDS = os.path.expanduser("~/.config/demo-kit/pingid-env.env")


def org_token():
    """Org worker (Environment Admin at org scope). Cannot create environments."""
    p = load_env_file(ORG_CREDS)
    return token(p["PINGONE_ADMIN_ENV_ID"], p["PINGONE_ADMIN_CLIENT_ID"], p["PINGONE_ADMIN_CLIENT_SECRET"])


def org_admin_token():
    """A worker holding Organization Admin at org scope (needed to create environments).

    Prefers the new environment's own worker once step02 has written it, so the rebuild
    does not depend on the old `pingid` environment surviving.
    """
    if os.path.exists(NEW_ENV_CREDS):
        p = load_env_file(NEW_ENV_CREDS)
        if p.get("ORG_ADMIN") == "true":
            return token(p["ENV_ID"], p["WORKER_CLIENT_ID"], p["WORKER_CLIENT_SECRET"])
    p = load_env_file(ORG_ADMIN_CREDS)
    return token(p["PINGID_ENV_ID"], p["PINGID_WORKER_CLIENT_ID"], p["PINGID_WORKER_CLIENT_SECRET"])


class AppFieldDropRefused(RuntimeError):
    """A PUT to a PingOne application object would drop fields (or the check could not be made)."""


# Exactly /environments/<uuid>/applications/<uuid>; sub-resources (/secret, /grants, ...) do not match.
_APP_OBJECT = re.compile(r"^/environments/[0-9a-fA-F-]{36}/applications/[0-9a-fA-F-]{36}/?$")
_APP_READONLY = {"_links", "id", "environment", "createdAt", "updatedAt"}


_EMPTY = (None, "", [], {})


def _dropped_paths(cur, new, prefix=""):
    """Dotted paths that are non-empty in `cur` but missing or empty in `new`.

    Recurses into nested objects (accessControl.group, ...), so keeping accessControl but removing its group is caught.
    A list counts only when it is emptied; replacing or shrinking a non-empty list is a change, not a wipe, and is allowed.
    """
    out = []
    for k, v in cur.items():
        if not prefix and k in _APP_READONLY:
            continue
        if v in _EMPTY:
            continue
        nv = new.get(k) if isinstance(new, dict) else None
        if nv in _EMPTY:
            out.append(prefix + k)
        elif isinstance(v, dict) and isinstance(nv, dict):
            out.extend(_dropped_paths(v, nv, prefix + k + "."))
    return out


def _app_put_check(tok, path, body):
    """Refuse a PUT to an application object whose body lacks fields the current object has.

    PingOne PUT replaces the whole object. On 2026-11-25 a save without accessControl, grant types,
    response types and signing settings wiped the Privilege app and every user-bound agent key went with it.
    Set P1_ALLOW_APP_FIELD_DROP=1 to skip the check on purpose.
    """
    rel = re.sub(r"^https://api\.pingone\.[a-z.]+/v1", "", path).split("?", 1)[0]
    if not _APP_OBJECT.match(rel):
        return
    if os.environ.get("P1_ALLOW_APP_FIELD_DROP") == "1":
        print(f"p1lib: P1_ALLOW_APP_FIELD_DROP=1, skipping the application field-drop check for {rel}", file=sys.stderr)
        return
    hint = ("PUT replaces the whole object: build the body from the GET result "
            "(or set P1_ALLOW_APP_FIELD_DROP=1 to override on purpose)")
    code, cur = api(tok, path, "GET")
    if code != 200 or not isinstance(cur, dict):
        raise AppFieldDropRefused(f"refusing PUT {rel}: could not read the current application (GET returned {code}), "
                                  f"so the field-drop check could not be made. {hint}")
    dropped = sorted(_dropped_paths(cur, body))
    if dropped:
        raise AppFieldDropRefused(f"refusing PUT {rel}: the body would drop {', '.join(dropped)}. {hint}")


def api(tok, path, method="GET", body=None, content_type="application/json"):
    if str(method).upper() == "PUT" and isinstance(body, dict):
        _app_put_check(tok, path, body)
    url = path if path.startswith("http") else f"https://api.pingone.{TLD}/v1{path}"
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, method=method, data=data,
                                 headers={"Authorization": "Bearer " + tok, "Content-Type": content_type})
    try:
        resp = urllib.request.urlopen(req)
        raw = resp.read()
        return resp.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        raw = e.read().decode(errors="replace")
        try:
            return e.code, json.loads(raw)
        except ValueError:
            return e.code, raw[:800]


def q(s):
    return urllib.parse.quote(s)


def read_state():
    return json.load(open(STATE)) if os.path.exists(STATE) else {}


def write_state(**kv):
    s = read_state()
    s.update(kv)
    json.dump(s, open(STATE, "w"), indent=2)
    return s


def write_secret_file(path, lines):
    """Write KEY=VALUE lines to a mode-600 file. Values are never echoed."""
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write("\n".join(lines) + "\n")
    os.chmod(path, 0o600)
