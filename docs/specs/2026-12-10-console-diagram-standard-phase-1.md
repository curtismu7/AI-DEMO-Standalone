# Console diagram standard — Phase 1 implementation

**Audience:** the shared Console kit and the recorded `agent-ui-mocks` fixture. **Scope:** stacked on PR #1274; no lab adoption or live Real run.

## Job and acceptance

The Request flow tells the run's story with white, lane-bordered actor boxes and a numbered, short caption on every revealed line. An optional compact strip under the unchanged canvas lists each revealed step and its redacted recorded API call.

Done means:
- Console actors are white with dark text in both themes, drawn at 190px wide and about 70px high, with a 14px name; non-Console diagram surfaces retain their styling. Every fit is capped at 1:1 without relying on `data-max-zoom`, `useConsoleWidths.maxZoom` or `zoomCap`; a taller canvas adds space rather than enlarging the actors.
- `hop.caption`, else `diagramCaption`, is truncated to about 28 characters and rendered with its hop number. Console labels keep at least 12px from actors and other labels. Self-hops draw as loops above their actors.
- The labelled `Show steps and API calls` switch is initially off. A visitor's explicit choice persists as `console-steps:<labId>` across remounts, Start over and mode changes; without an explicit choice those events remain off. An enabled empty run explains that steps will appear when reported.
- Chips derive only from `shown`: title, verdict word/shape and the existing redacted `callOf`/`callText` request. No request means no API row. Selection uses the diagram's existing handler. Desktop chips form one horizontally scrollable row of at most 56px; phone chips stack.
- The 240px desktop / 200px phone canvas, first-viewport prompt and Send, Details/Evidence, Poppy layout and kit pins remain intact.
- At 1600×1000 a two-token, CONTROL-refusal supplied graph keeps its dashed edge path and caption inside the canvas and every actor clear of `How to read this request flow`.
- Mock and recorded stubbed-Real fixture runs pass the browser geometry matrix (1600×1000, 1440×900, 375×812; light/dark; strip on/off). The steps switch and Reset have separate, non-overlapping rectangles and both fitters reserve the switch. Kit tests, UI-pattern and pin gates pass; the unrelated pre-existing CSS-parser baseline failure is recorded separately. The committed diff receives an independent review.

**Phone precedence:** this Phase 1 contract supersedes the older 128px-card / three-100px-column phone rule in `2026-12-08-console-then-details.md` §First-viewport standard. Generic phone runs use two 200px-centred actor columns and a fit no smaller than 13/14; the responsive actor rule tracks that readable fit from the same 190px CSS size. Poppy's explicitly opted-in geometry is unchanged. An unresolvable supplied layout must report no fit, never fall back to a 0.2 thumbnail. Explicit Reset restores positions and refits routes; readable phone reflow reports `data-supplied-fit=false` separately from `data-reflow-fit=true` so it never claims that the supplied coordinates fitted.

## Unhappy paths

Missing or long captions, repeated routes, no request, held/refused steps, empty runs and more than eight chips must not invent evidence, overlap geometry or wrap the desktop strip.

## Out of scope

Per-lab captions and vendoring, live tenants, Privilege objects, container/shelf/proxy changes, and changes to PR #1274's branch. No credentials are required.
