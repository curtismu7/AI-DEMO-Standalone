# Console reference sizing spec

**Status:** draft   **Owner:** curtismu7

## Goal

Make the approved Console reference mock's desktop proportions the canonical default, so visitors get a useful Chat beside readable evidence without resizing first. The diagram above it and the four-panel workspace retain their existing content and behavior.

## Acceptance criteria

1. An unsaved desktop grid uses `260px / flexible Chat / equal flexible Activity and Tokens`; Chat has a 240px minimum and 2.4fr share, evidence panels have 220px minima and 1fr each. This is the reference mock's existing declaration, not a Meridian-specific override.
2. The desktop diagram keeps its approved 240px default and existing resize range; the stacked phone diagram stays 200px.
3. An explicit saved Chat width remains an exact track; saved evidence shares, collapsed panels, pointer/keyboard resizing and independent height resizing still work. Resetting width returns to the new flexible default.
4. Compact and stacked breakpoints, Console/Details continuity, evidence redaction and empty/populated evidence behavior do not change.
5. Chromium inspects desktop and 375px layouts in light and dark, empty and populated, confirms no horizontal overflow and the existing prompt/Send first-viewport contract, and compares desktop proportions with the reference.
6. The changed kit is re-vendored into PingAir A2A hop from the reviewed exact canonical tree; no unrelated fleet re-vendor or container deployment is implied.

## Unhappy paths

- Missing or invalid local storage chooses the flexible default; resizing remains available for the mounted page.
- A saved Chat width remains clamped to preserve evidence reading minima.
- Compact rows retain working splitters; stacked rows remove them without changing content or run state.
- No new sizing rule may hide tokens, expose masked evidence, move Reset, submit a draft or substitute simulated evidence for a Real result.

## Out of scope

No typography, color, graph geometry, actor, protocol, run revelation, Console/Details navigation or tenant changes. No fixed 240px Chat, unequal Activity/Token default, smaller diagram, Meridian-only CSS, fleet-wide rollout, merge or deployment without owner authorization.

## Verification and publication

Canonical size regressions, focused and complete checks, exact-byte consumer comparison, browser evidence and independent exact-diff review precede ready PRs. The earlier Agent activity sizing spec's narrow fixed Chat is superseded by this owner-reference correction. The reference itself supplies the decisive proportions.
