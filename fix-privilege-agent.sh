#!/usr/bin/env bash
# Point the PingOne Privilege desktop agent back at the Pingid_Privillege tenant.
# Run it yourself, then approve the PingID prompt.
set -uo pipefail

AGENT=http://127.0.0.1:8008
CONTROLLER=https://privilege.pingone.com/
TENANT=5bfb4e12-8d71-4b81-8ef8-940b91728c05

# Prints "<AgentState> <PrefTenant>".
status() {
  curl -s -m 5 "$AGENT/status" | python3 -I -c 'import json,sys
def find(o,k):
    if isinstance(o,dict):
        if k in o: return o[k]
        for v in o.values():
            r=find(v,k)
            if r: return r
s=json.load(sys.stdin)
print(find(s,"AgentState") or "unknown", find(s,"PrefTenant") or "none")' 2>/dev/null
}

post() {
  local code
  code=$(curl -s -m 30 -o /dev/null -w '%{http_code}' -X POST "$AGENT/$1" -d "$2")
  echo "$1: HTTP $code"
}

now=$(status)
if [ -z "$now" ]; then
  echo "The agent does not answer on $AGENT. Open the PingOne Privilege app and run this again." >&2
  exit 1
fi
echo "Before: $now"
if [ "$now" = "connected $TENANT" ]; then
  echo "Already connected to the right tenant. Nothing to do."
  exit 0
fi

post enable "{\"ControllerURL\":\"$CONTROLLER\"}"
sleep 3
post setpreftenant "{\"Tenant\":\"$TENANT\"}"

echo "Approve the PingID prompt. Waiting up to 2 minutes..."
for _ in $(seq 1 40); do
  sleep 3
  now=$(status)
  if [ "$now" = "connected $TENANT" ]; then
    echo "Connected to Pingid_Privillege."
    exit 0
  fi
done

echo "Not connected. Last status: ${now:-no answer}" >&2
echo "Log: $HOME/Library/Logs/PingOne Privilege/main.log" >&2
exit 1
