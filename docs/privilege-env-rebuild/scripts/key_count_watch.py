#!/usr/bin/env python3
"""Alert when the number of agent access keys on the Privilege tenant DROPS. READ-ONLY: one GET of agentaccesskeys through the
desktop agent's local console API (https://local.procyon.ai:8643), never a write; prints and stores key NAMES only, never key values.

Why: on 2026-11-25 every user-bound key (and the HitlApprovers group object) disappeared overnight after the Privilege app lost its
accessControl group; the keys came back only because someone noticed. The console has no audit endpoint, so this records the evidence
at the moment it happens: which names went, whether they were user-bound or workload-bound, and the agent state.

Each poll compares with the previous good reading (a drop between two polls is the trigger; a rename is create + delete, so the count
does not dip). On a drop it writes one line to key-alerts.jsonl (mode 600), prints it, and shows a macOS notification. If the console
cannot be read for --blind polls in a row (the console wedges; the agent can say "connected" while port 8643 hangs) it says so once,
because a silent watcher is worse than none. State lives in ~/.config/demo-kit/agent-watch/ (key-baseline.json, key-alerts.jsonl).
Usage:  nohup python3 -I key_count_watch.py [--every 300] [--blind 6] [--tenant <env id>] &      one reading: --once      test: --selftest
"""
import json, os, ssl, subprocess, sys, time, urllib.error, urllib.request, uuid

OUT_DIR = os.path.expanduser("~/.config/demo-kit/agent-watch")
BASE_FILE, ALERT_FILE = os.path.join(OUT_DIR, "key-baseline.json"), os.path.join(OUT_DIR, "key-alerts.jsonl")
STATE_JSON = os.path.expanduser("~/Development/privilege-env-rebuild/state.json")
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


def read_keys(t):
    """{name: binding}. Raises on any failure so the caller counts it as a blind poll, never as a drop."""
    rq = urllib.request.Request(f"https://local.procyon.ai:8643/api/{t}/v1/agentaccesskeys?ObjectMeta.Namespace=default",
                                headers={"x-procyon-session-id": str(uuid.uuid4()), "accept": "application/json"})
    d = json.load(urllib.request.urlopen(rq, context=CTX, timeout=25))
    items = [o for v in d.values() if isinstance(v, list) for o in v]
    if not items and not any(isinstance(v, list) for v in d.values()): raise ValueError("no key list in the reply")
    return {o["ObjectMeta"]["Name"]: binding(o) for o in items}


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


def write_private(path, text, mode="w"):
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | (os.O_APPEND if mode == "a" else os.O_TRUNC), 0o600)
    with os.fdopen(fd, mode) as f: f.write(text)


def notify(title, msg):
    try: subprocess.run(["osascript", "-e", f'display notification {json.dumps(msg)} with title {json.dumps(title)} sound name "Basso"'], timeout=5)
    except Exception: pass


def load_baseline():
    try: return json.load(open(BASE_FILE))["keys"]
    except Exception: return None


def poll(t, state, quiet=False):
    """One reading. state = {"fails": int, "told_blind": bool}. Returns a short status string."""
    try: cur = read_keys(t)
    except Exception as e:
        state["fails"] += 1
        if state["fails"] >= int(arg("--blind", "6")) and not state["told_blind"]:
            state["told_blind"] = True
            ev = {"at": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "kind": "blind", "polls_failed": state["fails"], "last_error": type(e).__name__, "agent": agent_state()}
            write_private(ALERT_FILE, json.dumps(ev) + "\n", "a"); print("ALERT " + json.dumps(ev), flush=True)
            if not quiet: notify("Key watcher is blind", f"console unreadable for {state['fails']} polls; agent {ev['agent']}")
        return f"unreadable ({type(e).__name__}) x{state['fails']}"
    if state["told_blind"]: print(json.dumps({"at": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "kind": "recovered"}), flush=True)
    state["fails"], state["told_blind"] = 0, False
    prev = load_baseline(); alert = compare(prev, cur)
    if alert:
        ev = {"at": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "kind": "KEY COUNT DROPPED", **alert, "agent": agent_state()}
        write_private(ALERT_FILE, json.dumps(ev) + "\n", "a"); print("ALERT " + json.dumps(ev), flush=True)
        if not quiet: notify("Privilege key count dropped", f"{alert['count_before']} -> {alert['count_after']}: {', '.join(alert['gone'][:4])}{' ...' if len(alert['gone']) > 4 else ''}")
    write_private(BASE_FILE, json.dumps({"at": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "keys": cur}))
    return f"{len(cur)} keys" + (" DROP" if alert else "")


def selftest():
    u = lambda *n: {x: "user" for x in n}; w = lambda *n: {x: "workload" for x in n}
    a = {**u("a", "b", "c"), **w("n1")}
    assert compare(None, a) is None, "first reading is a baseline, not a drop"
    assert compare(a, a) is None and compare(a, {**a, "d": "user"}) is None, "same or higher count must not alert"
    r = compare(a, w("n1")); assert r and r["count_before"] == 4 and r["count_after"] == 1 and r["gone"] == ["a", "b", "c"], r
    assert r["gone_by_binding"] == {"user": 3} and r["survivors_by_binding"] == {"workload": 1}, r
    ren = {**u("a", "b", "c2"), **w("n1")}; assert compare(a, ren) is None, "a rename keeps the count: no alert"
    print("selftest ok");


if __name__ == "__main__":
    if "--selftest" in sys.argv: selftest(); sys.exit(0)
    os.makedirs(OUT_DIR, mode=0o700, exist_ok=True)
    T, every, st = tenant(), int(arg("--every", "300")), {"fails": 0, "told_blind": False}
    print(f"key watcher on {T[:8]}: every {every}s; baseline {BASE_FILE}; alerts {ALERT_FILE}", flush=True)
    while True:
        print(time.strftime("%H:%M:%S"), poll(T, st), flush=True)
        if "--once" in sys.argv: break
        time.sleep(every)
