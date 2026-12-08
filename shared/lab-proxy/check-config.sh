#!/bin/sh
# Guards the lab-proxy config: a STATIC proxy_pass to a container DNS name makes nginx refuse to
# start when that lab's container is down, which takes the shelf and EVERY lab offline (seen 2026-11-06).
# Every proxy_pass must go through a runtime-resolved variable (set $x host:port; proxy_pass http://$x)
# or the $lab_upstream map, so the proxy boots regardless of which labs are running.
# https:// upstreams count too (2026-11-24: two static https:// /keys routes slipped past an http-only check and made reload.sh's validation fail).
# Usage: ./check-config.sh [nginx.conf]
set -e
CONF="${1:-$(dirname "$0")/nginx.conf}"
BAD=$(grep -nE 'proxy_pass\s+https?://[A-Za-z0-9._-]+:' "$CONF" | grep -vE 'proxy_pass\s+https?://(\$|host\.docker\.internal|127\.0\.0\.1|localhost)' || true)
if [ -n "$BAD" ]; then
  echo "FAIL: static proxy_pass to a container name (nginx will not start while that container is down):" >&2
  echo "$BAD" >&2
  exit 1
fi
# A DNS label is at most 63 characters. A compose container name <project>-<service>-1 is over that for a lab whose name is 33+ characters
# (privilege-bedrock-assume-role-lab, 2026-11-24): Docker DNS answers "Format error" and the lab 502s/hangs. Use the service name instead
# (compose registers it as an alias on the lab's network).
LONG=$(grep -nE '[A-Za-z0-9-]{64,}:[0-9]+' "$CONF" || true)
if [ -n "$LONG" ]; then
  echo "FAIL: an upstream host name is longer than 63 characters (not a valid DNS label); use the compose service name:" >&2
  echo "$LONG" >&2
  exit 1
fi
# X-Forwarded-Proto must be the browser's scheme ($scheme or https), never a variable naming the upstream's scheme: labs trust the
# X-Forwarded-Host/Proto pair for Mock sign-in only when it matches SHELF_URL (https). Sending the upstream's "http" (2026-12-06,
# $final_scheme on the /api fallback) refused every Mock run behind the proxy with "Mock sign-in: refused behind a proxy" (403).
PROTO=$(grep -nE 'X-Forwarded-Proto' "$CONF" | grep -vE 'X-Forwarded-Proto[[:space:]]+(\$scheme|https);' || true)
if [ -n "$PROTO" ]; then
  echo "FAIL: X-Forwarded-Proto must be \$scheme or https (the browser's scheme), not the upstream's:" >&2
  echo "$PROTO" >&2
  exit 1
fi
# A Referer-routed request (the page's /api and /assets calls) must reach the lab with the same Host as the page itself: labs refuse a
# Host that is not on LAB_ALLOWED_HOSTS. 2026-12-06: three $lab_host_r entries used the container-style name and pingcli went blank (403 bad_host).
HOSTS=$(awk '
  /^map \$route_lab \$lab_host_r \{/ { inmap = 1; next }
  inmap && /^\}/ { inmap = 0; next }
  inmap && NF >= 2 && $1 !~ /^#/ { v = $2; sub(/;$/, "", v); hr[$1] = v; ln[$1] = NR }
  /location = \/[^ ]+\/ / && /proxy_set_header Host / {
    k = $0; sub(/.*location = \//, "", k); sub(/\/.*/, "", k)
    h = $0; sub(/.*proxy_set_header Host /, "", h); sub(/;.*/, "", h); loc[k] = h
  }
  END { for (k in hr) if ((k in loc) && loc[k] != hr[k]) printf "%d: %s sends Host %s, its page route sends %s\n", ln[k], k, hr[k], loc[k] }
' "$CONF")
if [ -n "$HOSTS" ]; then
  echo "FAIL: a Referer-routed Host differs from the lab's own page route (the lab refuses it with 403 bad_host):" >&2
  echo "$HOSTS" >&2
  exit 1
fi
# Every lab in the cookie maps needs its Referer-routed entries too: a page's /api calls carry its Referer, and a lab with no
# $lab_upstream_r entry falls to the default (the shelf), which 404s them. 2026-12-06: recognize had only the cookie entries and
# Mock sign-in failed in the browser (curl, with no Referer, worked).
MISSING=$(awk '
  /^map \$cookie_lab \$lab_upstream \{/ { m = "c"; next }
  /^map \$route_lab \$lab_upstream_r \{/ { m = "u"; next }
  /^map \$cookie_lab \$lab_host \{/ { m = "ch"; next }
  /^map \$route_lab \$lab_host_r \{/ { m = "h"; next }
  m != "" && /^\}/ { m = ""; next }
  m == "c" && NF >= 2 && $1 !~ /^#/ && $1 != "default" { c[$1] = NR }
  m == "u" && NF >= 2 && $1 !~ /^#/ && $1 != "default" { u[$1] = 1 }
  m == "ch" && NF >= 2 && $1 !~ /^#/ && $1 != "default" { ch[$1] = NR }
  m == "h" && NF >= 2 && $1 !~ /^#/ && $1 != "default" { h[$1] = 1 }
  END { for (k in c) { if (!(k in u)) printf "%d: %s has no $lab_upstream_r entry\n", c[k], k; } for (k in ch) if (!(k in h)) printf "%d: %s has no $lab_host_r entry\n", ch[k], k }
' "$CONF")
if [ -n "$MISSING" ]; then
  echo "FAIL: a lab in the cookie maps has no Referer-routed entry (its page's /api calls reach the shelf and 404):" >&2
  echo "$MISSING" >&2
  exit 1
fi
# Running labs can return a useful JSON 4xx/5xx (e.g. PF's pi.flow authorization refusal). Never turn
# those answers into the generic HTML down-page. Disabling interception also requires a local
# error_page: otherwise upstream connection failures are not routed to the friendly page at all.
JSON_ROUTE=$(awk '
  /^    location \/ \{/ { generic = NR }
  /^    location \/api\/ \{/ { api = NR; in_api = 1; next }
  in_api && /proxy_intercept_errors off;/ { intercept = 1 }
  in_api && /error_page 502 503 504 \/__lab-down.html;/ { down = 1 }
  in_api && /^    }/ { in_api = 0 }
  END {
    if (!intercept || !down) print "FAIL: /api/ must disable interception and retain its own down-page error_page"
    if (!api || !generic || api > generic) print "FAIL: the JSON API route must precede the catch-all route"
  }
' "$CONF")
if [ -n "$JSON_ROUTE" ]; then
  echo "$JSON_ROUTE" >&2
  exit 1
fi

echo "ok: every proxy_pass resolves at request time; X-Forwarded-Proto is the browser's scheme"
