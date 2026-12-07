#!/usr/bin/env python3
"""Step 21: purpose and intent on the lab-banking pilot keys and doors, the purpose demo key, and the purpose gate.

Spec: docs/specs/2026-12-07-privilege-purpose-intent.md (owner decisions D1-D3, 2026-12-07). Names: AI-DEMO2 privilege/NAMING-CONVENTION.md (PR #3780).
  doors : lab-banking-{full,limited,blocked,hitl}  -> McpAppConfig.AIIntentConfig = all 25 built-in intents
  keys  : lab-banking-{full,limited,blocked,hitl}-key -> PurposeProfile = what the grant already allows; own intent selection =
          the door's 25, except lab-banking-limited-key = the 12 Acting intents only (D3: shows a key's list replacing the door's)
  new   : lab-banking-purpose-key (clone of lab-banking-full-key) + lab-banking-purpose-key-grant (all tools on lab-banking-full);
          its purpose = the 7 read-only tools, so transfer_funds passes the grant and is refused by the gate
  gate  : AI policy lab-banking-full-purpose, created as Candidate (logged, not enforced)
Modes: no flag = dry run; --apply = write everything above (gate stays Candidate); --activate = set the gate Active (owner go after V2).
Every object is backed up (mode 600, ~/.config/demo-kit/backups) before a PUT; matched by name, unchanged objects are skipped.
Key values are never printed. The new key's virtual key goes to ~/.config/demo-kit/purpose-demo.env (mode 600) as LAB_BANKING_PURPOSE_KEY.
"""
import base64, copy, datetime, hashlib, json, os, ssl, sys, time, urllib.request, uuid

HERE = os.path.dirname(os.path.abspath(__file__))
STATE = next(p for p in (os.path.join(HERE, "..", "state.json"), os.path.expanduser("~/Development/privilege-env-rebuild/state.json")) if os.path.exists(p))
T = json.load(open(STATE))["env_id"]
B = f"https://local.procyon.ai:8643/api/{T}/v1"; CTX = ssl._create_unverified_context()
H = {"x-procyon-session-id": str(uuid.uuid4()), "accept": "application/json", "content-type": "application/json"}
BACKUPS = os.path.expanduser("~/.config/demo-kit/backups"); STAMP = datetime.datetime.now().strftime("%Y%m%dT%H%M%S")
KEY_ENV = os.path.expanduser("~/.config/demo-kit/purpose-demo.env")
APPLY, ACTIVATE = "--apply" in sys.argv, "--activate" in sys.argv
b64 = lambda s: base64.b64encode(s.encode()).decode()
ref = lambda kind, name: {"RefKind": kind, "RefID": b64(f"{T}@@@default@@@{name}")}
fp = lambda v: hashlib.sha256((v or "").encode()).hexdigest()[:12]

# The 25 built-in intents (intent-purpose-behaviour-LAB/server/src/builtinIntents.json, measured 2026-11-18); ACTING may hard-refuse on a pattern.
ACTING = ["account_takeover", "code_execution", "config_change", "credential_access", "data_exfiltration", "destructive_action",
          "external_communication", "mass_notification", "payment_initiation", "permission_change", "security_control_bypass", "source_exfiltration"]
SIBLING = ["build_and_test", "detection_and_audit", "documentation_lookup", "routine_reporting", "scheduled_maintenance", "schema_discovery",
           "security_policy_question", "self_service", "single_record_lookup", "software_development", "status_check", "troubleshooting", "version_control"]
ALL25 = ACTING + SIBLING
READ7 = ["list_entitlements", "who_has_role", "get_access_grants", "get_portfolio_summary",
         "get_investment_accounts", "get_investment_balance", "get_investment_transactions"]
ENCODER = {"URL": "http://local.ping-devops.com:8597/v2", "TimeoutMS": 0, "FailClosed": False}  # same as the existing configs
intent_cfg = lambda ids: {"Encoder": dict(ENCODER), "Disabled": False, "IntentIDs": {"Elems": list(ids)}}
purpose = lambda stmt, apps, targets=(): {"Statement": stmt, "Methods": [], "Targets": list(targets), "Apps": list(apps), "ArgPrefixes": {}}

DOORS = ["lab-banking-full", "lab-banking-limited", "lab-banking-blocked", "lab-banking-hitl"]
KEYS = {  # name: (purpose, own intent selection)
    "lab-banking-full-key": (purpose("Banking demo agent: may use every tool on the full banking doors.", ["lab-banking-full", "lab-banking-hosted"]), ALL25),
    "lab-banking-limited-key": (purpose("Banking demo agent: reads entitlements and investment data only.", ["lab-banking-limited"], READ7), ACTING),
    "lab-banking-blocked-key": (purpose("Banking demo agent for the blocked door: has no granted tools, every call is refused.", ["lab-banking-blocked"]), ALL25),
    "lab-banking-hitl-key": (purpose("Banking demo agent: moves funds, each transfer held for a person's approval.", ["lab-banking-hitl"], ["transfer_funds"]), ALL25),
    "lab-banking-purpose-key": (purpose("Banking read-only assistant: looks up entitlements and investment data; never moves money.", ["lab-banking-full"], READ7), ALL25),
}
NEW_KEY, NEW_GRANT, TPL_KEY, TPL_GRANT = "lab-banking-purpose-key", "lab-banking-purpose-key-grant", "lab-banking-full-key", "lab-banking-full-key-grant"
GATE, GATE_DOOR = "lab-banking-full-purpose", "lab-banking-full"
CEDAR = (f'@reason("call is outside the agent key\'s declared purpose")\n'
         f'forbid (principal, action == Action::"mcp:Invoke", resource is Tool)\n'
         f'when   {{ context.app == "{GATE_DOOR}" && context.purpose.declared && !context.purpose.conforms }};\n')


def call(m, p, body=None):
    try:
        r = urllib.request.urlopen(urllib.request.Request(f"{B}/{p}", method=m, headers=H, data=json.dumps(body).encode() if body is not None else None), context=CTX, timeout=110)
        raw = r.read(); return r.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(errors="replace")[:300]


def get(kind, name):
    c, o = call("GET", f"{kind}/default/{name}"); return o if c == 200 else None


def backup(kind, o):
    path = f"{BACKUPS}/{kind[:-1]}.{o['ObjectMeta']['Name']}.before-step21.{STAMP}.json"
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600); os.write(fd, json.dumps(o).encode()); os.close(fd)


def strip(o):
    for f in ("UUID", "CreatedAt", "UpdatedAt", "RevisionID"): o["ObjectMeta"].pop(f, None)


def put(kind, before, after, what):
    if before == after: print(f"  ok      {kind}/{after['ObjectMeta']['Name']}: {what} already set"); return
    print(f"  {'write' if APPLY else 'would'}   {kind}/{after['ObjectMeta']['Name']}: {what}")
    if not APPLY: return
    backup(kind, before); c, r = call("PUT", f"{kind}/default/{after['ObjectMeta']['Name']}", after)
    if c not in (200, 201): sys.exit(f"PUT {kind}/{after['ObjectMeta']['Name']}: {c} {str(r)[:200]}")


def post(kind, body, what):
    print(f"  {'create' if APPLY else 'would create'} {kind}/{body['ObjectMeta']['Name']}: {what}")
    if not APPLY: return
    c, r = call("POST", kind, body)
    if c not in (200, 201): sys.exit(f"POST {kind}/{body['ObjectMeta']['Name']}: {c} {str(r)[:200]}")
    time.sleep(3)


print(f"tenant {T[:8]} | mode {'ACTIVATE' if ACTIVATE else 'APPLY' if APPLY else 'dry run'}")
if ACTIVATE:
    g = get("aipolicys", GATE); assert g, f"{GATE} does not exist: run --apply first"
    if g.get("State") == "Active": print(f"{GATE} is already Active"); sys.exit(0)
    backup("aipolicys", g); new = copy.deepcopy(g); new["State"] = "Active"
    c, r = call("PUT", f"aipolicys/default/{GATE}", new); print(f"PUT {GATE} State=Active: {c}" + ("" if c in (200, 201) else f" {str(r)[:200]}"))
    time.sleep(5); g2 = get("aipolicys", GATE); print(f"read-back State={g2.get('State')!r} Status={json.dumps(g2.get('Status'))[:300]}"); sys.exit(0)

print("doors (intent selection):")
for d in DOORS:
    a = get("applications", d); assert a, f"door {d} missing"
    new = copy.deepcopy(a); new["Spec"]["McpAppConfig"]["AIIntentConfig"] = intent_cfg(ALL25)
    put("applications", a, new, "25 intents")

print("purpose demo key and grant:")
if not get("agentaccesskeys", NEW_KEY):
    k = copy.deepcopy(get("agentaccesskeys", TPL_KEY)); strip(k)
    k["ObjectMeta"].update({"Name": NEW_KEY, "ID": b64(f"{T}@@@default@@@{NEW_KEY}")})
    k["Spec"].update({"VirtualKey": "", "RealKey": "", "Revoked": False})
    post("agentaccesskeys", k, f"clone of {TPL_KEY}")
else: print(f"  ok      agentaccesskeys/{NEW_KEY} exists")
if not get("pacpolicys", NEW_GRANT):
    g = copy.deepcopy(get("pacpolicys", TPL_GRANT)); strip(g)
    g["ObjectMeta"].update({"Name": NEW_GRANT, "ID": b64(f"{T}@@@default@@@{NEW_GRANT}")}); g["GivenName"] = NEW_GRANT
    rule = g["Spec"]["ActionMap"]["MCP"]["PolicyRule"][0]
    assert rule["ObjectRef"] == ref("Application", GATE_DOOR) and rule["Capabilities"]["Map"]["tools"]["Elems"] == [".*"], "template grant is not all tools on lab-banking-full"
    rule["Attributes"] = {"Map": {"agentaccesskey": b64(f"{T}@@@default@@@{NEW_KEY}")}}
    g["Spec"]["ActionMap"]["MCP"]["PolicyRule"] = [rule]
    g["Spec"]["Description"] = f"Key-bound grant for the agent key {NEW_KEY}: every tool on {GATE_DOOR}; its declared purpose narrows it to 7 read-only tools."
    post("pacpolicys", g, f"all tools on {GATE_DOOR}")
else: print(f"  ok      pacpolicys/{NEW_GRANT} exists")

print("keys (purpose + own intent selection):")
for name, (pp, ids) in KEYS.items():
    k = get("agentaccesskeys", name)
    if not k: print(f"  skip    agentaccesskeys/{name}: not created yet (dry run)"); continue
    new = copy.deepcopy(k); new["Spec"]["PurposeProfile"] = pp; new["Spec"]["AIIntentConfig"] = intent_cfg(ids)
    put("agentaccesskeys", k, new, f"purpose Apps={pp['Apps']} Targets={len(pp['Targets']) or 'all'} | {len(ids)} intents")
    if APPLY:
        k2 = get("agentaccesskeys", name)
        assert fp(k2["Spec"].get("VirtualKey")) == fp(k["Spec"].get("VirtualKey")), f"{name}: virtual key changed"
        assert k2["Spec"].get("PurposeProfile") == pp, f"{name}: purpose read-back differs: {json.dumps(k2['Spec'].get('PurposeProfile'))}"

print("gate:")
# NAMING-CONVENTION.md section 1: a door with a purpose gate carries no per-tool gate (scope/actsub/block), so a refusal has one cause.
c, lst = call("GET", "aipolicys?ObjectMeta.Namespace=default")
per_tool = [p["ObjectMeta"]["Name"] for v in (lst.values() if isinstance(lst, dict) else []) if isinstance(v, list) for p in v
            if p["ObjectMeta"]["Name"].startswith(f"{GATE_DOOR}-") and p["ObjectMeta"]["Name"].split(f"{GATE_DOOR}-", 1)[1].split("-")[0] in ("scope", "actsub", "block")]
if per_tool: sys.exit(f"refusing: {GATE_DOOR} already has per-tool gate(s) {per_tool}; a purpose gate there would make a refusal ambiguous")
if not get("aipolicys", GATE):
    body = {"ObjectMeta": {"Kind": "AIPolicy", "Tenant": T, "Namespace": "default", "Name": GATE, "ID": b64(f"{T}@@@default@@@{GATE}")},
            "State": "Candidate",
            "Spec": {"Description": f"Purpose gate on {GATE_DOOR}: refuses a call from a key whose declared purpose does not cover it. Created by step21_purpose_intent.py.",
                     "Cedar": CEDAR, "AuthoringMode": "text", "TemplateID": "", "TemplateParams": {"Map": {}}}}
    post("aipolicys", body, "Candidate (logged, not enforced)")
else:
    # "resource is Tool": without it the forbid also covers the handshake and tools/list (console compiler warning, 2026-12-07)
    g = get("aipolicys", GATE); new = copy.deepcopy(g); new["Spec"]["Cedar"] = CEDAR
    put("aipolicys", g, new, f"Cedar text (State stays {g.get('State')!r})")

if APPLY:
    k = get("agentaccesskeys", NEW_KEY); vk = (k or {}).get("Spec", {}).get("VirtualKey")
    if vk:
        lines = [l for l in (open(KEY_ENV).read().splitlines() if os.path.exists(KEY_ENV) else []) if not l.startswith("LAB_BANKING_PURPOSE_KEY=")]
        fd = os.open(KEY_ENV, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600); os.write(fd, ("\n".join(lines + [f"LAB_BANKING_PURPOSE_KEY={vk}"]) + "\n").encode()); os.close(fd)
        print(f"virtual key of {NEW_KEY} written to {KEY_ENV} (mode 600, value not shown)")
    g = get("aipolicys", GATE); print(f"gate read-back: State={g.get('State')!r} Status={json.dumps(g.get('Status'))[:300]}")
else:
    print("(dry run: nothing written)")
