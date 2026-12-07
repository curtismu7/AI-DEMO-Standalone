#!/bin/bash
# hop-detail copies (REPORT-ONLY until the fleet is current): every hopDetail.mjs a lab vendors must equal, byte for byte,
# some version of shared/hop-detail/hopDetail.mjs in this repo's history (or the working tree). A copy that matches none
# was edited in the lab (a weakened redact() would let tokens into a recording), and prints "DIVERGED (report)".
# An older version is fine here (fleet-drift.mjs reports it as BEHIND). Labs usually vendor it to server/src/vendor/hopDetail.mjs, but the check finds every copy anywhere in a lab.
# Usage: scripts/check-hop-detail.sh [lab-dir ...]   (default: standalone/*-LAB). REPORT=0 makes a DIVERGED copy exit 1.
set -u
META="$(cd "$(dirname "$0")/.." && pwd)"
REPORT="${REPORT:-1}"
REL=shared/hop-detail/hopDetail.mjs
labs=("$@")
[ ${#labs[@]} -eq 0 ] && labs=("$META"/standalone/*-LAB)
known="$(git hash-object --no-filters "$META/$REL")"
for c in $(git -C "$META" log --format=%H -- "$REL" 2>/dev/null); do
  b="$(git -C "$META" rev-parse --verify --quiet "$c:$REL" 2>/dev/null)" && known="$known $b"
done
status=0
for lab in "${labs[@]}"; do
  [ -d "$lab" ] || continue
  name="$(basename "$lab")"
  while IFS= read -r f; do
    rel="${f#"$lab"/}"
    b="$(git hash-object --no-filters "$f")"
    case " $known " in
      *" $b "*) echo "OK      $name hop-detail $rel" ;;
      *) echo "DIVERGED (report)  $name hop-detail $rel: equals no version of $REL (edited in the lab?)"; [ "$REPORT" = "0" ] && status=1 ;;
    esac
  done < <(find "$lab" -name hopDetail.mjs -not -path '*/node_modules/*' -not -path '*/.git/*' 2>/dev/null)
done
exit $status
