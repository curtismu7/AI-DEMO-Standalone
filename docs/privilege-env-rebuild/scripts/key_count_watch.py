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
agent can say "connected" while port 8643 hangs) it says so once (kind "blind"); a PingOne read that fails for --blind polls says so once
too (kind "blind-pingone"), counted separately, because a silent watcher is worse than none. An old baseline without the aip / groups / ac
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


def console_items(t, path):
    """GET one console list; returns its objects. Raises on any failure so the caller counts it as a blind poll, never as a loss."""
    rq = urllib.request.Request(f"https://local.procyon.ai:8643/api/{t}/v1/{path}?ObjectMeta.Namespace=default",
                                headers={"x-procyon-session-id": str(uuid.uuid4()), "accept": "application/json"})
    d = json.load(urllib.request.urlopen(rq, context=CTX, timeout=25))
    if not any(isinstance(v, list) for v in d.values()): raise ValueError(f"no {path} list in the reply")
    return [o for v in d.values() if isinstance(v, list) for o in v]


def read_console(t):
    """({key name: binding}, {AI policy name: State}, {group id: name}). Raises if any of the three reads fails."""
    keys = {o["ObjectMeta"]["Name"]: binding(o) for o in console_items(t, "agentaccesskeys")}
    aip = {o["ObjectMeta"]["Name"]: o.get("State") or "" for o in console_items(t, "aipolicys")}
    groups = {o["ObjectMeta"]["Name"]: (o.get("Spec") or {}).get("Description") or "" for o in console_items(t, "groups")}
    return keys, aip, groups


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


def count_fail(state, kind, e, quiet, title):
    """Count one failed read of source kind ("" console, "-pingone"); say so once after --blind in a row."""
    f, told = "fails" + kind, "told_blind" + kind
    state[f] += 1
    if state[f] >= int(arg("--blind", "6")) and not state[told]:
        state[told] = True
        ev = {"at": now(), "kind": "blind" + kind, "polls_failed": state[f], "last_error": type(e).__name__, "agent": agent_state()}
        emit(ev, title, f"unreadable for {state[f]} polls; agent {ev['agent']}", quiet)


def count_ok(state, kind):
    if state["told_blind" + kind]: print(json.dumps({"at": now(), "kind": "recovered" + kind}), flush=True)
    state["fails" + kind], state["told_blind" + kind] = 0, False


def poll(t, state, quiet=False):
    """One reading. state = {"fails", "told_blind", "fails-pingone", "told_blind-pingone"}. Returns a short status string."""
    pb = load_baseline()
    try: keys, aip, groups = read_console(t)
    except Exception as e:
        count_fail(state, "", e, quiet, "Key watcher is blind")
        return f"unreadable ({type(e).__name__}) x{state['fails']}"
    count_ok(state, "")
    base = {"at": now(), "keys": keys, "aip": sorted(n for n, s in aip.items() if s == "Active"), "groups": groups}
    notes = []
    alert = compare(pb["keys"] if pb and "keys" in pb else None, keys)
    if alert:
        notes.append("DROP")
        emit({"at": now(), "kind": "KEY COUNT DROPPED", **alert, "agent": agent_state()}, "Privilege key count dropped",
             f"{alert['count_before']} -> {alert['count_after']}: {short_list(alert['gone'])}", quiet)
    alert = compare_aip(pb, aip)
    if alert:
        notes.append("AIP LOST")
        emit({"at": now(), "kind": "ACTIVE AI POLICY LOST", **alert, "agent": agent_state()}, "Active AI policy lost", short_list(alert["lost"]), quiet)
    alert = compare_groups(pb, groups)
    if alert:
        notes.append("GROUP LOST")
        emit({"at": now(), "kind": "GROUP LOST", **alert, "agent": agent_state()}, "Privilege group lost",
             short_list([f"{g['id']} {g['name']}".strip() for g in alert["lost"]]), quiet)
    try: ac = read_ac(t)
    except Exception as e:
        count_fail(state, "-pingone", e, quiet, "Key watcher cannot read PingOne")
        if pb and "ac" in pb: base["ac"] = pb["ac"]          # keep the last good value; do not forget it
        notes.append(f"pingone unreadable ({type(e).__name__}) x{state['fails-pingone']}")
    else:
        count_ok(state, "-pingone")
        base["ac"] = ac
        alert = compare_ac(pb, ac)
        if alert:
            notes.append("ACCESS CONTROL")
            emit({"at": now(), "kind": "APP ACCESS CONTROL CHANGED", "app": APP_NAME, **alert, "agent": agent_state()},
                 "Privilege app accessControl changed", f"{APP_NAME}: {alert['before']} -> {alert['after']}", quiet)
    write_private(BASE_FILE, json.dumps(base))
    ac_txt = "n/a" if "ac" not in base else "none" if base["ac"] is None else f"{len(base['ac'].split(':', 1)[1].split(','))} group(s)"
    return f"{len(keys)} keys, {len(base['aip'])} active AI policies, {len(groups)} groups, accessControl {ac_txt}" + "".join(" " + n for n in notes)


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
    print("selftest ok")


if __name__ == "__main__":
    if "--selftest" in sys.argv: selftest(); sys.exit(0)
    os.makedirs(OUT_DIR, mode=0o700, exist_ok=True)
    quiet = "--quiet" in sys.argv or os.environ.get("KEY_WATCH_QUIET") == "1"
    T, every = tenant(), int(arg("--every", "300"))
    st = {"fails": 0, "told_blind": False, "fails-pingone": 0, "told_blind-pingone": False}
    print(f"key watcher on {T[:8]}: every {every}s; baseline {BASE_FILE}; alerts {ALERT_FILE}", flush=True)
    while True:
        print(time.strftime("%H:%M:%S"), poll(T, st, quiet), flush=True)
        if "--once" in sys.argv: break
        time.sleep(every)
