#!/usr/bin/env python3
"""Step 22: roll purpose and intent out to the remaining lab MCP keys and lab-* MCP doors (after the step 21 pilot).

Spec: docs/specs/2026-12-07-privilege-purpose-intent.md ("Rollout"). Owner go 2026-12-07.
  keys : the lab MCP keys below -> PurposeProfile with Apps = every app in the key's key-bound grants, Targets/Methods empty
         (measured 2026-12-07: a purpose that matches the grant conforms, and Apps alone restricts nothing without a gate),
         and, when the key has no intent selection of its own (or the leftover 17-intent one), the 25 built-ins.
  doors: every lab-* application with an McpAppConfig and no intent selection -> the 25 built-ins.
  encoder for every new selection: the in-cluster semantic-cache encoder (the gateway speaks its /info + /embed protocol).
No gate is added here: a key with a declared purpose is only refused on a door that has a <door>-purpose gate.
Dry run by default; --apply writes. Backup (mode 600) before each PUT, read-back after, key virtual keys checked unchanged.
"""
import base64, copy, datetime, hashlib, json, os, ssl, sys, urllib.request, uuid

HERE = os.path.dirname(os.path.abspath(__file__))
STATE = next(p for p in (os.path.join(HERE, "..", "state.json"), os.path.expanduser("~/Development/privilege-env-rebuild/state.json")) if os.path.exists(p))
T = json.load(open(STATE))["env_id"]
B = f"https://local.procyon.ai:8643/api/{T}/v1"; CTX = ssl._create_unverified_context()
H = {"x-procyon-session-id": str(uuid.uuid4()), "accept": "application/json", "content-type": "application/json"}
BACKUPS = os.path.expanduser("~/.config/demo-kit/backups"); STAMP = datetime.datetime.now().strftime("%Y%m%dT%H%M%S")
APPLY = "--apply" in sys.argv
fp = lambda v: hashlib.sha256((v or "").encode()).hexdigest()[:12]
dec = lambda s: base64.b64decode(s).decode().split("@@@")[-1]

ENCODER = {"URL": "http://privilege-semantic-cache-encoder.ping-devops-cmuir.svc.cluster.local:8080", "TimeoutMS": 5000, "FailClosed": False}
ALL25 = ["account_takeover", "code_execution", "config_change", "credential_access", "data_exfiltration", "destructive_action",
         "external_communication", "mass_notification", "payment_initiation", "permission_change", "security_control_bypass", "source_exfiltration",
         "build_and_test", "detection_and_audit", "documentation_lookup", "routine_reporting", "scheduled_maintenance", "schema_discovery",
         "security_policy_question", "self_service", "single_record_lookup", "software_development", "status_check", "troubleshooting", "version_control"]
LEFTOVER17 = 17  # the selection the "testing logging" keys carried; replaced like the pilot's
KEYS = {  # key: statement (Apps come from its grants)
    "lab-opensearch-hitl-key": "OpenSearch access-review agent for the HITL and hosted labs.",
    "lab-obo-pf-key": "On-behalf-of demo agent: calls whoami with a PingFederate-exchanged token.",
    "lab-pftoken-key": "PingFederate-token demo agent: searches OpenSearch through the pftoken door.",
    "lab-spiffe-issuer-key": "Workload-identity (SPIFFE) demo agent: a few read tools through the limited aggregate door.",
    "lab-a2a-main-key": "A2A main agent: calls the worker agent and its MCP tools.",
    "lab-a2a-worker-key": "A2A worker agent: answers the main agent using its granted MCP tools.",
    "lab-agent": "Shared lab agent: calls the aggregate doors for the standalone labs.",
    "agg-delegate": "Aggregate demo agent acting as a delegate on the limited aggregate door.",
    "agg-guest": "Aggregate demo agent acting as a guest on the limited aggregate door.",
}


def call(m, p, body=None):
    try:
        r = urllib.request.urlopen(urllib.request.Request(f"{B}/{p}", method=m, headers=H, data=json.dumps(body).encode() if body is not None else None), context=CTX, timeout=110)
        raw = r.read(); return r.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(errors="replace")[:300]


def lst(kind):
    c, d = call("GET", f"{kind}?ObjectMeta.Namespace=default"); assert c == 200, (kind, c)
    return {o["ObjectMeta"]["Name"]: o for v in d.values() if isinstance(v, list) for o in v}


def put(kind, before, after, what):
    name = after["ObjectMeta"]["Name"]
    if before == after: print(f"  ok      {kind}/{name}: already set"); return
    print(f"  {'write' if APPLY else 'would'}   {kind}/{name}: {what}")
    if not APPLY: return
    path = f"{BACKUPS}/{kind[:-1]}.{name}.before-step22.{STAMP}.json"
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600); os.write(fd, json.dumps(before).encode()); os.close(fd)
    c, r = call("PUT", f"{kind}/default/{name}", after)
    if c not in (200, 201): sys.exit(f"PUT {kind}/{name}: {c} {str(r)[:200]}")
    c, g = call("GET", f"{kind}/default/{name}")
    if kind == "agentaccesskeys":
        assert fp(g["Spec"].get("VirtualKey")) == fp(before["Spec"].get("VirtualKey")), f"{name}: virtual key changed"
        assert g["Spec"].get("PurposeProfile") == after["Spec"].get("PurposeProfile"), f"{name}: purpose read-back differs"


apps, keys, pols = lst("applications"), lst("agentaccesskeys"), lst("pacpolicys")
granted = {}
for p in pols.values():
    for rules in (p["Spec"].get("ActionMap") or {}).values():
        for r in rules.get("PolicyRule") or []:
            ak = ((r.get("Attributes") or {}).get("Map") or {}).get("agentaccesskey")
            if ak: granted.setdefault(dec(ak), set()).add(dec(r["ObjectRef"]["RefID"]))
print(f"tenant {T[:8]} | mode {'APPLY' if APPLY else 'dry run'}")

print("keys:")
for name, stmt in KEYS.items():
    k = keys.get(name)
    if not k: print(f"  skip    agentaccesskeys/{name}: not in the tenant"); continue
    app_list = sorted(granted.get(name, []))
    if not app_list: print(f"  skip    agentaccesskeys/{name}: no key-bound grant, so no Apps to declare"); continue
    new = copy.deepcopy(k); sp = new["Spec"]
    sp["PurposeProfile"] = {"Statement": stmt, "Methods": [], "Targets": [], "Apps": app_list, "ArgPrefixes": {}}
    ic = sp.get("AIIntentConfig"); ids = ((ic or {}).get("IntentIDs") or {}).get("Elems") or []
    note = f"purpose Apps={app_list}"
    if not ids or len(ids) == LEFTOVER17:
        sp["AIIntentConfig"] = {"Encoder": dict(ENCODER), "Disabled": False, "IntentIDs": {"Elems": list(ALL25)}}; note += " | 25 intents"
    else:
        note += f" | keeps its own {len(ids)} intents"
    put("agentaccesskeys", k, new, note)

print("doors:")
for name, a in sorted(apps.items()):
    mc = a["Spec"].get("McpAppConfig")
    if not name.startswith("lab-") or not mc: continue
    if mc.get("AIIntentConfig"): print(f"  ok      applications/{name}: has an intent selection"); continue
    new = copy.deepcopy(a); new["Spec"]["McpAppConfig"]["AIIntentConfig"] = {"Encoder": dict(ENCODER), "Disabled": False, "IntentIDs": {"Elems": list(ALL25)}}
    put("applications", a, new, "25 intents")
if not APPLY: print("(dry run: nothing written)")
