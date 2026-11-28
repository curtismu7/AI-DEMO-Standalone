#!/usr/bin/env python3
"""Alert when the Privilege tenant silently loses something it needs. READ-ONLY: GETs through the desktop agent's local console API
(https://local.procyon.ai:8643: agentaccesskeys, aipolicys, groups) plus one read of the PingOne app list with the read-only lab worker;
never a write; prints and stores NAMES and id prefixes only, never key values, client secrets or tokens.

What it watches, and why (each one bit us):
  KEY COUNT DROPPED          the agent-key count fell. 2026-11-25: every user-bound key (and the HitlApprovers group object) disappeared
                             overnight after the "PingOne Privilege" app lost its accessControl group; the keys came back only because
                             someone noticed. The console has no audit endpoint, so this records which names went, user- or workload-bound.
  ACTIVE AI POLICY LOST      a policy that was Active in the last good reading is gone or no longer Active. The HITL hold policy for door
                             opensearch-hitl2 was deleted and the door then failed OPEN (held calls returned 200) for two days unnoticed.
  GROUP LOST                 a Privilege group (for example HitlApprovers) that existed in the last reading is gone (id first 8 chars + name).
  APP ACCESS CONTROL CHANGED the PingOne app "PingOne Privilege" had an accessControl group and now has none or a different one (the cause of
                             the 2026-11-25 loss). Read with the lab worker in ~/.config/demo-kit/privilege-env-5bfb4e12-lab-worker.env.

Each poll compares with the previous good reading (a key drop between two polls is the trigger; a rename is create + delete, so the count
does not dip). On an alert it writes one line to key-alerts.jsonl (mode 600), prints it, and shows a macOS notification (--quiet or
KEY_WATCH_QUIET=1 suppresses the notification, for tests). If the console cannot be read for --blind polls in a row (the console wedges; the
agent can say "connected" while port 8643 hangs) it says so once (kind "blind"; blind-aip / blind-groups only when the key read works but that one does not); a PingOne read that fails for --blind polls says so once
too (kind "blind-pingone"), counted separately, because a silent watcher is worse than none. Each source (keys, AI policies, groups, PingOne accessControl) is read, compared and counted on its own, so a wedged console never silences the accessControl check and a failing groups read never stops the key-count check. Known noise: renaming an Active policy (create new, delete old) raises ACTIVE AI POLICY LOST once, and adding a group to the app's accessControl raises APP ACCESS CONTROL CHANGED once; both then become the new baseline.
An old baseline without the aip / groups / ac
fields never alerts on the first reading; it just records them. State lives in ~/.config/demo-kit/agent-watch/ (key-baseline.json,
key-alerts.jsonl); KEY_WATCH_DIR relocates it (tests must, so they never touch the live files).
Usage:  nohup python3 -I key_count_watch.py [--every 300] [--blind 6] [--tenant <env id>] [--quiet] &      one reading: --once      test: --selftest
"""
import base64, json, os, ssl, subprocess, sys, time, urllib.error, urllib.parse, urllib.request, uuid

OUT_DIR = os.path.expanduser(os.environ.get("KEY_WATCH_DIR") or "~/.config/demo-kit/agent-watch")
BASE_FILE, ALERT_FILE = os.path.join(OUT_DIR, "key-baseline.json"), os.path.join(OUT_DIR, "key-alerts.jsonl")
STATE_JSON = os.path.expanduser("~/Development/privilege-env-rebuild/state.json")
WORKER_ENV = os.path.expanduser("~/.config/demo-kit/privilege-env-5bfb4e12-lab-worker.env")
APP_NAME = "PingOne Privilege"
arg = lambda n, d: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
CTX = ssl._create_unverified_context()          # the agent's console uses a local certificate for local.procyon.ai


def tenant():
    t = arg("--tenant", None)
    if t: return t
    try: return json.load(open(STATE_JSON))["env_id"]
    except Exception: sys.exit(f"no tenant: pass --tenant <env id> or keep {STATE_JSON}")


def binding(k):
    sp = k.get("Spec", {})
    if (sp.get("CustodianRef") or {}).get("RefID"): return "workload"
    if (sp.get("UserRef") or {}).get("RefID"): return "user"
    return "none"


# Keys that mark a reply as an error body even when the HTTP status was 200 (the console is Go-style, so check case-insensitively).
ERROR_KEYS = {"error", "errors", "message", "code", "status", "reason", "detail", "details"}


def console_items(t, path):
    """GET one console list; returns its objects. Raises on any failure so the caller counts it as a blind poll, never as a loss."""
    rq = urllib.request.Request(f"https://local.procyon.ai:8643/api/{t}/v1/{path}?ObjectMeta.Namespace=default",
                                headers={"x-procyon-session-id": str(uuid.uuid4()), "accept": "application/json"})
    d = json.load(urllib.request.urlopen(rq, context=CTX, timeout=25))
    if not isinstance(d, dict): raise ValueError(f"unexpected {path} reply")
    if not any(isinstance(v, list) for v in d.values()):
        if {str(k).lower() for k in d} & ERROR_KEYS: raise ValueError(f"{path} reply is an error body")
        return []                                       # a valid reply with no list: every object of that kind is gone, which is the worst case, not a wedge
    return [o for v in d.values() if isinstance(v, list) for o in v]


def read_keys(t): return {o["ObjectMeta"]["Name"]: binding(o) for o in console_items(t, "agentaccesskeys")}
def read_aip(t): return {o["ObjectMeta"]["Name"]: o.get("State") or "" for o in console_items(t, "aipolicys")}
def read_groups(t): return {o["ObjectMeta"]["Name"]: (o.get("Spec") or {}).get("Description") or "" for o in console_items(t, "groups")}


def ac_str(app):
    """String form of an app's accessControl group ids ("TYPE:id1,id2"), or None when it has no group."""
    g = (app.get("accessControl") or {}).get("group") or {}
    ids = sorted(x["id"] for x in g.get("groups") or [])
    return f"{g.get('type', '')}:{','.join(ids)}" if ids else None


def read_ac(t):
    """accessControl string of the PingOne app "PingOne Privilege", read with the READ-ONLY lab worker. Raises on any failure."""
    env = dict(l.strip().split("=", 1) for l in open(WORKER_ENV) if "=" in l and not l.startswith("#"))
    basic = base64.b64encode(f"{env['WORKER_CLIENT_ID']}:{env['WORKER_CLIENT_SECRET']}".encode()).decode()
    rq = urllib.request.Request(f"https://auth.pingone.com/{t}/as/token", data=urllib.parse.urlencode({"grant_type": "client_credentials"}).encode(),
                                headers={"Authorization": "Basic " + basic, "Content-Type": "application/x-www-form-urlencoded"})
    tok = json.load(urllib.request.urlopen(rq, timeout=20))["access_token"]
    rq = urllib.request.Request(f"https://api.pingone.com/v1/environments/{t}/applications", headers={"Authorization": "Bearer " + tok})
    apps = json.load(urllib.request.urlopen(rq, timeout=20))["_embedded"]["applications"]
    app = next((a for a in apps if a.get("name") == APP_NAME), None)
    if app is None: raise LookupError(f'no app named "{APP_NAME}"')
    return ac_str(app)


def agent_state():
    try:
        d = json.load(urllib.request.urlopen("http://127.0.0.1:8008/status", timeout=3))
        return f"{d.get('AgentState')}/{d.get('ControllerConnectionStatus')}/{d.get('ProxyConnectionStatus')}"
    except Exception as e: return f"unreadable ({type(e).__name__})"


def compare(prev, cur):
    """prev, cur: {name: binding}. Returns an alert dict when the count dropped, else None."""
    if prev is None or len(cur) >= len(prev): return None
    gone = sorted(set(prev) - set(cur))
    return {"count_before": len(prev), "count_after": len(cur), "gone": gone,
            "gone_by_binding": {b: sum(1 for n in gone if prev[n] == b) for b in sorted({prev[n] for n in gone})},
            "survivors_by_binding": {b: sum(1 for n in cur if cur[n] == b) for b in sorted(set(cur.values()))}}


# pb = the previous baseline dict (None on the very first run). A field missing from it (an old baseline) means "not recorded yet": no alert.
def compare_aip(pb, cur):
    """cur: {policy name: State}. Alert when a name that was Active before is gone or no longer Active."""
    if not pb or "aip" not in pb: return None
    gone = sorted(n for n in pb["aip"] if n not in cur)
    demoted = sorted(n for n in pb["aip"] if n in cur and cur[n] != "Active")
    return {"lost": sorted(gone + demoted), "gone": gone, "no_longer_active": demoted} if gone or demoted else None


def compare_groups(pb, cur):
    """cur: {group id: name}. Alert when a group id from the previous reading is gone."""
    if not pb or "groups" not in pb: return None
    lost = [{"id": i[:8], "name": pb["groups"][i]} for i in sorted(pb["groups"]) if i not in cur]
    return {"lost": lost} if lost else None


def compare_ac(pb, cur):
    """cur: ac_str() of the app now. Alert when accessControl was set and is now none or different."""
    if not pb or "ac" not in pb or pb["ac"] is None or pb["ac"] == cur: return None
    short = lambda a: None if a is None else {"type": a.split(":", 1)[0], "groups": [i[:8] for i in a.split(":", 1)[1].split(",")]}
    return {"before": short(pb["ac"]), "after": short(cur)}


def write_private(path, text, mode="w"):
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | (os.O_APPEND if mode == "a" else os.O_TRUNC), 0o600)
    with os.fdopen(fd, mode) as f: f.write(text)


def write_atomic(path, text):
    """Write a private file without ever leaving it half-written (a kill mid-write used to reset every baseline silently)."""
    tmp = path + ".tmp"
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f: f.write(text)
    os.replace(tmp, path)


def notify(title, msg):
    try: subprocess.run(["osascript", "-e", f'display notification {json.dumps(msg)} with title {json.dumps(title)} sound name "Basso"'], timeout=5)
    except Exception: pass


def load_baseline():
    try: return json.load(open(BASE_FILE))
    except Exception: return None


def now(): return time.strftime("%Y-%m-%dT%H:%M:%S%z")


def emit(ev, title, msg, quiet):
    write_private(ALERT_FILE, json.dumps(ev) + "\n", "a"); print("ALERT " + json.dumps(ev), flush=True)
    if not quiet: notify(title, msg)


def short_list(names): return ", ".join(names[:4]) + (" ..." if len(names) > 4 else "")


# Each source is read, compared and counted on its own, so one failing read never blinds another (the PingOne accessControl check must
# keep working while the console is wedged, and a failing groups read must not stop the key-count check).
SOURCES = {  # name: (reader, blind-kind suffix, title when blind)
    "keys": (read_keys, "", "Key watcher is blind"),
    "aip": (read_aip, "-aip", "Key watcher cannot read AI policies"),
    "groups": (read_groups, "-groups", "Key watcher cannot read groups"),
    "ac": (read_ac, "-pingone", "Key watcher cannot read PingOne"),
}


def count_fail(state, suffix, e, quiet, title):
    """Count one failed read of a source; say so once after --blind in a row."""
    f, told = "fails" + suffix, "told_blind" + suffix
    state[f] = state.get(f, 0) + 1
    if state[f] >= int(arg("--blind", "6")) and not state.get(told):
        if suffix in ("-aip", "-groups") and state.get("fails", 0) > 0: return    # the console is blind as a whole; the "blind" alert says so
        state[told] = True
        ev = {"at": now(), "kind": "blind" + suffix, "polls_failed": state[f], "last_error": type(e).__name__, "agent": agent_state()}
        emit(ev, title, f"unreadable for {state[f]} polls; agent {ev['agent']}", quiet)


def count_ok(state, suffix):
    if state.get("told_blind" + suffix): print(json.dumps({"at": now(), "kind": "recovered" + suffix}), flush=True)
    state["fails" + suffix], state["told_blind" + suffix] = 0, False


def poll(t, state, quiet=False, sources=None):
    """One reading of every source. state is a dict the caller keeps between polls. Returns a short status string."""
    sources = sources or SOURCES
    pb = load_baseline()
    base = dict(pb) if pb else {}                       # a field is replaced only when its own read succeeded
    cur, notes = {}, []
    for name, (reader, suffix, title) in sources.items():
        try: cur[name] = reader(t)
        except Exception as e:
            count_fail(state, suffix, e, quiet, title)
            notes.append(f"{name} unreadable ({type(e).__name__}) x{state['fails' + suffix]}")
        else: count_ok(state, suffix)
    base["at"] = now()
    if "keys" in cur:
        alert = compare(pb["keys"] if pb and "keys" in pb else None, cur["keys"])
        if alert:
            notes.append("DROP")
            emit({"at": now(), "kind": "KEY COUNT DROPPED", **alert, "agent": agent_state()}, "Privilege key count dropped",
                 f"{alert['count_before']} -> {alert['count_after']}: {short_list(alert['gone'])}", quiet)
        base["keys"] = cur["keys"]
    if "aip" in cur:
        alert = compare_aip(pb, cur["aip"])
        if alert:
            notes.append("AIP LOST")
            emit({"at": now(), "kind": "ACTIVE AI POLICY LOST", **alert, "agent": agent_state()}, "Active AI policy lost", short_list(alert["lost"]), quiet)
        base["aip"] = sorted(n for n, s in cur["aip"].items() if s == "Active")
    if "groups" in cur:
        alert = compare_groups(pb, cur["groups"])
        if alert:
            notes.append("GROUP LOST")
            emit({"at": now(), "kind": "GROUP LOST", **alert, "agent": agent_state()}, "Privilege group lost",
                 short_list([f"{g['id']} {g['name']}".strip() for g in alert["lost"]]), quiet)
        base["groups"] = cur["groups"]
    if "ac" in cur:
        alert = compare_ac(pb, cur["ac"])
        if alert:
            notes.append("ACCESS CONTROL")
            emit({"at": now(), "kind": "APP ACCESS CONTROL CHANGED", "app": APP_NAME, **alert, "agent": agent_state()},
                 "Privilege app accessControl changed", f"{APP_NAME}: {alert['before']} -> {alert['after']}", quiet)
        base["ac"] = cur["ac"]
    if cur: write_atomic(BASE_FILE, json.dumps(base))
    ac = base.get("ac", "n/a")
    ac_txt = "n/a" if "ac" not in base else "none" if ac is None else f"{len(ac.split(':', 1)[1].split(','))} group(s)"
    n = lambda k, word: f"{len(base[k])} {word}" if k in base else f"? {word}"          # "?" = never read successfully
    summary = f"{n('keys', 'keys')}, {n('aip', 'active AI policies')}, {n('groups', 'groups')}, accessControl {ac_txt}"
    return summary + "".join(" " + n for n in notes)


def selftest():
    u = lambda *n: {x: "user" for x in n}; w = lambda *n: {x: "workload" for x in n}
    a = {**u("a", "b", "c"), **w("n1")}
    assert compare(None, a) is None, "first reading is a baseline, not a drop"
    assert compare(a, a) is None and compare(a, {**a, "d": "user"}) is None, "same or higher count must not alert"
    r = compare(a, w("n1")); assert r and r["count_before"] == 4 and r["count_after"] == 1 and r["gone"] == ["a", "b", "c"], r
    assert r["gone_by_binding"] == {"user": 3} and r["survivors_by_binding"] == {"workload": 1}, r
    ren = {**u("a", "b", "c2"), **w("n1")}; assert compare(a, ren) is None, "a rename keeps the count: no alert"
    # Active AI policies
    pb = {"aip": ["hold", "permit"]}
    act = {"hold": "Active", "permit": "Active"}
    assert compare_aip(None, act) is None and compare_aip({"keys": a}, {}) is None, "first reading / old baseline without aip: no alert"
    assert compare_aip(pb, act) is None, "an Active policy still Active: no alert"
    assert compare_aip(pb, {**act, "new": "Active", "cand": "Candidate"}) is None, "new policies (Active or Candidate) must not alert"
    assert compare_aip({"aip": []}, {}) is None, "nothing was Active, nothing lost"
    r = compare_aip(pb, {"permit": "Active"}); assert r == {"lost": ["hold"], "gone": ["hold"], "no_longer_active": []}, r
    r = compare_aip(pb, {"hold": "Candidate", "permit": "Active"}); assert r == {"lost": ["hold"], "gone": [], "no_longer_active": ["hold"]}, r
    r = compare_aip(pb, {"hold": "", "permit": "Active"}); assert r and r["no_longer_active"] == ["hold"], "blank State is not Active"
    r = compare_aip(pb, {}); assert r and r["lost"] == ["hold", "permit"], r
    # groups
    gb = {"groups": {"1f0b2141-5a26-4601": "PrivilegeAdmins", "9c9c9c9c-0000-0000": ""}}
    assert compare_groups(None, {}) is None and compare_groups({"keys": a}, {}) is None, "first reading / old baseline without groups: no alert"
    assert compare_groups(gb, {**gb["groups"]}) is None and compare_groups(gb, {**gb["groups"], "new-id": "x"}) is None, "same or a new group: no alert"
    r = compare_groups(gb, {"9c9c9c9c-0000-0000": ""}); assert r == {"lost": [{"id": "1f0b2141", "name": "PrivilegeAdmins"}]}, r
    r = compare_groups(gb, {}); assert r and [g["id"] for g in r["lost"]] == ["1f0b2141", "9c9c9c9c"], r
    # app accessControl
    app = lambda ids, ty="ANY_GROUP": {"name": "PingOne Privilege", "accessControl": {"group": {"type": ty, "groups": [{"id": i} for i in ids]}}}
    assert ac_str(app(["g2", "g1"])) == "ANY_GROUP:g1,g2" and ac_str({"name": "x"}) is None and ac_str(app([])) is None and ac_str({"accessControl": None}) is None
    s = ac_str(app(["1f0b2141-aaaa"]))
    assert compare_ac(None, s) is None and compare_ac({"keys": a}, None) is None, "first reading / old baseline without ac: no alert"
    assert compare_ac({"ac": s}, s) is None and compare_ac({"ac": None}, None) is None, "same state: no alert"
    assert compare_ac({"ac": None}, s) is None, "none -> set is a repair, not a loss"
    r = compare_ac({"ac": s}, None); assert r == {"before": {"type": "ANY_GROUP", "groups": ["1f0b2141"]}, "after": None}, r
    r = compare_ac({"ac": s}, ac_str(app(["77777777-bbbb"]))); assert r["after"] == {"type": "ANY_GROUP", "groups": ["77777777"]}, r
    r = compare_ac({"ac": s}, ac_str(app(["1f0b2141-aaaa", "77777777-bbbb"]))); assert r and len(r["after"]["groups"]) == 2, "a changed set alerts"
    assert "aaaa" not in json.dumps(compare_ac({"ac": s}, None)), "only the first 8 chars of a group id are printed"
    # poll(): independence of the sources, with mocked readers and a temp state dir (never the live files)
    import contextlib, io, tempfile, urllib.error
    global BASE_FILE, ALERT_FILE
    old_files, old_state, tmp = (BASE_FILE, ALERT_FILE), agent_state, tempfile.mkdtemp()
    globals()["agent_state"] = lambda: "selftest"          # no call to the live agent API
    BASE_FILE, ALERT_FILE = os.path.join(tmp, "b.json"), os.path.join(tmp, "a.jsonl")
    try:
        ok = lambda v: (lambda _t: v)
        def boom(_t): raise urllib.error.URLError("wedged")
        def src(keys, aip, groups, ac): return {"keys": (keys, "", "k"), "aip": (aip, "-aip", "a"), "groups": (groups, "-groups", "g"), "ac": (ac, "-pingone", "p")}
        def run(st, **kw):
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf): r = poll("T", st, True, src(**kw))
            return r, [json.loads(l[6:])["kind"] for l in buf.getvalue().splitlines() if l.startswith("ALERT ")]
        good = dict(keys=ok(a), aip=ok({"hold": "Active"}), groups=ok({"g1id-xxxx": "G"}), ac=ok("ANY_GROUP:g1"))
        st = {}; assert run(st, **good)[1] == [], "first reading is a baseline"
        # the reviewer's scenario: console wedged AND accessControl wiped: the PingOne alarm still fires
        r, kinds = run(st, keys=boom, aip=boom, groups=boom, ac=ok(None)); assert kinds == ["APP ACCESS CONTROL CHANGED"], (r, kinds)
        assert load_baseline()["keys"] == a and load_baseline()["aip"] == ["hold"], "failed reads keep the last good values"
        # a failing groups read does not stop the key-count check
        r, kinds = run(st, keys=ok(w("n1")), aip=ok({"hold": "Active"}), groups=boom, ac=ok(None)); assert kinds == ["KEY COUNT DROPPED"], (r, kinds)
        # each source has its own blind counter and says so once
        st = {}; sys.argv += ["--blind", "2"]
        try:
            run(st, keys=ok(a), aip=ok({}), groups=ok({}), ac=ok("ANY_GROUP:g1"))
            assert run(st, keys=ok(a), aip=ok({}), groups=ok({}), ac=boom)[1] == []
            assert run(st, keys=ok(a), aip=ok({}), groups=ok({}), ac=boom)[1] == ["blind-pingone"], "PingOne blind alert, alone"
            assert run(st, keys=ok(a), aip=ok({}), groups=ok({}), ac=boom)[1] == [], "told once"
        finally: del sys.argv[-2:]
        # a wedged console is ONE blind alert, not three; aip / groups speak only when the key read works but that one does not
        st = {}; sys.argv += ["--blind", "2"]
        try:
            run(st, **good)
            assert run(st, keys=boom, aip=boom, groups=boom, ac=ok("ANY_GROUP:g1"))[1] == []
            assert run(st, keys=boom, aip=boom, groups=boom, ac=ok("ANY_GROUP:g1"))[1] == ["blind"], "one alert for a wedged console"
            assert run(st, keys=ok(a), aip=boom, groups=boom, ac=ok("ANY_GROUP:g1"))[1] == ["blind-aip", "blind-groups"], "the console is back but these two still fail"
        finally: del sys.argv[-2:]
        # an empty valid reply is 'everything of that kind is gone', not 'blind'
        import unittest.mock as mock
        with mock.patch("urllib.request.urlopen", lambda *a, **k: io.BytesIO(json.dumps({"ListMeta": {}}).encode())): assert console_items("T", "aipolicys") == []
        with mock.patch("urllib.request.urlopen", lambda *a, **k: io.BytesIO(json.dumps({"error": "x"}).encode())):
            try: console_items("T", "aipolicys"); raise SystemExit("an error-shaped reply must raise")
            except ValueError: pass
        for body in ({"Message": "up", "Code": 503}, {"Status": "Failure"}, {"Details": "x"}, {"error": "x"}, {"reason": "x"}):
            with mock.patch("urllib.request.urlopen", lambda *a, _b=body, **k: io.BytesIO(json.dumps(_b).encode())):
                try: console_items("T", "groups"); raise SystemExit(f"an error-shaped 200 reply {body} must raise")
                except ValueError: pass
        with mock.patch("urllib.request.urlopen", lambda *a, **k: io.BytesIO(b"{}")): assert console_items("T", "groups") == []
        st = {}; run(st, **good); r, kinds = run(st, keys=ok(a), aip=ok({}), groups=ok({}), ac=ok("ANY_GROUP:g1"))
        assert kinds == ["ACTIVE AI POLICY LOST", "GROUP LOST"], (r, kinds)
        assert not os.path.exists(BASE_FILE + ".tmp"), "the baseline is replaced atomically, no .tmp left"
    finally: BASE_FILE, ALERT_FILE = old_files; globals()["agent_state"] = old_state
    print("selftest ok")


if __name__ == "__main__":
    if "--selftest" in sys.argv: selftest(); sys.exit(0)
    os.makedirs(OUT_DIR, mode=0o700, exist_ok=True)
    quiet = "--quiet" in sys.argv or os.environ.get("KEY_WATCH_QUIET") == "1"
    T, every = tenant(), int(arg("--every", "300"))
    st = {}
    print(f"key watcher on {T[:8]}: every {every}s; baseline {BASE_FILE}; alerts {ALERT_FILE}", flush=True)
    while True:
        print(time.strftime("%H:%M:%S"), poll(T, st, quiet), flush=True)
        if "--once" in sys.argv: break
        time.sleep(every)
