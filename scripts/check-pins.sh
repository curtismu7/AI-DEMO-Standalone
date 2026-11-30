#!/bin/bash
# Final UI standard 2026-11-29 §6a.7 (REPORT-ONLY in wave 1): a lab's <pkg>.sha256 must equal
# shared/<pkg>/<pkg>.sha256 at SOME commit in the meta repo's history — a lab that hand-edits a
# vendored file and re-hashes it fails this check even though its pin matches nothing canonical.
# Pins live beside their vendored folder (web/src/diagram-kit/diagram-kit.sha256) or in scripts/
# (standalone-ui.sha256). Usage: scripts/check-pins.sh [lab-dir ...]
# Wave 1: always exits 0; findings print as "DRIFT (report)". Set REPORT=0 to enforce.
set -u
META="$(cd "$(dirname "$0")/.." && pwd)"
REPORT="${REPORT:-1}"
labs=("$@")
[ ${#labs[@]} -eq 0 ] && labs=("$META"/standalone/*-LAB)
status=0
for lab in "${labs[@]}"; do
  [ -d "$lab" ] || continue
  name="$(basename "$lab")"
  found=0
  while IFS= read -r pin; do
    base="$(basename "$pin" .sha256)"
    canon="$META/shared/$base/$base.sha256"
    [ -f "$canon" ] || continue
    found=1
    h="$(cut -d' ' -f1 "$pin")"
    if grep -q "^$h" "$canon" 2>/dev/null; then
      echo "OK      $name $base: pin matches the canonical history"
    else
      cur="$(cut -d' ' -f1 "$canon")"
      if [ "$h" = "$cur" ]; then
        echo "OK      $name $base: pin matches the current canonical pin"
      else
        echo "DRIFT (report)  $name $base: pin $h is in neither the canonical history nor the current pin — the vendored copy may be hand-edited"
        [ "$REPORT" = "0" ] && status=1
      fi
    fi
  done < <(find "$lab" -name '*.sha256' -not -path '*/node_modules/*' -not -path '*/.git/*' 2>/dev/null)
  [ "$found" = "0" ] && echo "note    $name: no pins matched a shared/<pkg>/<pkg>.sha256"
done
exit $status
