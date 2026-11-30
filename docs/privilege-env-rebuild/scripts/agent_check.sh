#!/usr/bin/env bash
# Read-only health check for the local PingOne Privilege desktop agent. Changes nothing:
# it only GETs /status and probes the console port, and PRINTS the fix for you to run.
# Usage: agent_check.sh [tenant-id]   (default: PRIV_TENANT, else the 5bfb4e12 tenant)
# Exit 0 = all good, 1 = something to fix (the exact command is printed).
# Why: after an agent daemon restart PrefTenant is cleared and MFA then fails with
# "Failed to initiate MFA" (SETUP-Privilege-gateway-GUIDE.md, Lessons), and `connected` can
# coexist with a console listener that never answers TLS. /status alone shows neither.
set -u
TENANT="${1:-${PRIV_TENANT:-5bfb4e12-8d71-4b81-8ef8-940b91728c05}}"
API="http://127.0.0.1:8008"
CONSOLE="https://local.procyon.ai:8643/ui/"
bad=0
ok()   { echo "  OK    $*"; }
fail() { echo "  FAIL  $*"; bad=1; }
note() { echo "  NOTE  $*"; }
field() { printf '%s' "$STATUS" | grep -oE "\"$1\":\"[^\"]*\"" | head -1 | cut -d'"' -f4; }
setpref() { echo "        curl -s -X POST $API/setpreftenant -H 'content-type: application/json' -d '{\"Tenant\":\"$TENANT\"}'"; }

STATUS=$(curl -s -m 5 "$API/status" 2>/dev/null)
if [ -z "$STATUS" ]; then
  fail "agent API on 127.0.0.1:8008 does not answer. Open the PingOne Privilege app; if it is running, restart it."
  exit 1
fi
STATE=$(field AgentState); CTRL=$(field ControllerConnectionStatus); PROXY=$(field ProxyConnectionStatus); PREF=$(field PrefTenant)

echo "Agent: state=$STATE controller=$CTRL proxy=$PROXY"
if [ -z "$PREF" ]; then
  fail "PrefTenant is not set (a daemon restart clears it; MFA then fails with 'Failed to initiate MFA'). Run:"
  setpref
elif [ "$PREF" != "$TENANT" ]; then
  fail "PrefTenant is $PREF, expected $TENANT. Run:"
  setpref
else
  ok "PrefTenant = $TENANT"
fi

case "$STATE" in
  connected) ok "AgentState connected" ;;
  mfa-required) fail "waiting for MFA: in the app pick 'iPhone ... (PingID Mobile)' (SMS, Email, Touch ID fail) and approve the push within ~5 min" ;;
  *) fail "AgentState is '$STATE' (not connected): press Connect in the app" ;;
esac
if [ "$STATE" = "connected" ]; then
  [ "$CTRL" = "READY" ] && ok "controller READY" || fail "controller not READY"
  [ "$PROXY" = "READY" ] && ok "proxy READY" || fail "proxy not READY"
  CODE=$(curl -sk -m 10 -o /dev/null -w '%{http_code}' "$CONSOLE" 2>/dev/null)
  if [ -n "$CODE" ] && [ "$CODE" != "000" ]; then
    ok "console answers (HTTP $CODE)"
  elif nc -z -w3 127.0.0.1 8643 2>/dev/null; then
    # The agent looks up the calling process (lsof) for every loopback connection, so a probe from
    # a script or an AI agent's shell can hang while a browser works. Advisory only: confirm in a browser.
    note "console port 8643 accepts TCP but this probe got no TLS answer. Open $CONSOLE in a browser; if that hangs too, the listener is wedged: restart the agent daemon, then set PrefTenant at once:"
    echo "        sudo launchctl kickstart -k system/com.procyon.ai"
    setpref
  else
    fail "console port 8643 refuses connections although the agent says connected"
  fi
else
  note "controller, proxy and console checks skipped until the agent is connected"
fi
exit $bad
