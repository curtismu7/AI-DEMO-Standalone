# Optional Console diagram defaults and supplied content fit

**Status:** Tier 2 implementation specification, 2026-12-11
**Owner:** curtismu7

## What and for whom

Allow a Console integrator with a supplied shallow graph to choose its initial diagram height without editing the vendored kit. A2A will opt into 200px while every existing consumer retains current `main`'s ordinary 240px desktop and 200px phone defaults (the pre-rebase 160px statement was superseded by `main`). Once the graph reports geometry, its measured content still determines automatic height.

The related, owner-requested four-column space-reclamation tasks and standard are `2026-12-11-console-space-and-height.md`. A second opt-in, `diagramContentFit`, uses measured readable supplied actors and population-aware route corridors; legacy consumers retain their existing estimation. An adapter can supply optional `displayNodes` display-only width/height hints and `displayEdges` width/position-derived handle/curve records without replacing canonical graph identities or returned evidence. The kit reconciles missing handles and curves in the same projection so the drawn and measured routes cannot disagree. `displayEdges` are geometry, never changes to a hop's result, labels or registry data. Caption bounds from the real `EdgeLabels` placement callback are measured separately from those display-size hints: a later caption cannot replace tall-actor bounds, and displaced or wrapped captions contribute to the final canvas height.

## Acceptance and unhappy paths

- `ConsoleViews` accepts optional `diagramDefaultHeight`, forwarded through `Console` as `useDiagramHeight`'s `initialHeight` with fit-content behavior.
- The ordinary Console desktop default remains current `main`'s 240px and the phone default remains 200px. A2A's explicit option starts its desktop supplied graph at 200px without overriding other consumers. Geometry measurement still owns automatic fit-content height after the initial render. The compact placeholder's separate 120px minimum is unchanged. An ordinary opted-out populated Console retains its 240px initial desktop height but may measure to the required 228px minimum, which is also its visitor-resize floor.
- A saved height still wins, including an existing ordinary desktop preference of 160–227px restored across introduction of the 228px floor. Its accessible minimum temporarily matches the restored value; the next intentional resize uses 228px. Phone resizing retains its separate 160px minimum, so ArrowUp and Home never increase the initial 200px diagram. Reset and double-click clearing still return to automatic content fit.
- Actual graph geometry can later replace only the automatic height, never the visitor's explicit choice. Publication is tracked separately from the numeric value, so a changed or invalid host option replaces only an unpublished automatic value; real content equal to the old default remains authoritative. An unchanged initial default must not mask public-option changes after Reset.
- Add a failing-first canonical test for the option and existing saved-height precedence; run the canonical Console test suite.

## Out of scope

Changing topology or evidence; changing another consumer's default; changing default canvas CSS; lab-specific identifiers in the kit; A2A vendoring and UI changes (owned by its isolated repo branch); deployment.

## Delivery gates

- [x] Failing-first canonical geometry regressions exposed the default-option and display-hint defects.
- [x] Synchronized canonical/mock package passes its byte-for-byte pin.
- [ ] Isolated final focused browser suite, complete browser suite, root/shared tests and production build are green.
- [ ] Independent reviewer approves the regenerated exact diff.
- [ ] Canonical PR has green CI at the exact approved head and the owner authorizes merge/publication.
- [ ] A2A re-vendors only that published package, records its source identity, completes its suites, build and Chromium acceptance, then receives its own exact-head review/CI and owner publication approval.

A2A independently completes its tests and real-Chromium checks before publication. No deployment is part of this change.
