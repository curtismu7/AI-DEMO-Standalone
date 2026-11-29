# agent-run canonical amendments (needed before customer-agent-LAB can adopt)

**Status:** agreed (owner: "merge 734 then start customer-agent-LAB"; owner's UI-STANDARD amendments 1-3 are already on main)   **Owner:** curtismu7   **Tier:** 2 (shared components every lab will vendor)

Source: the four read-only scouts of 2026-11-28 over customer-agent-LAB (worktree `customer-agent-LAB-wt/agent-run-adopt`) against `shared/agent-run`. The lab already has an "Agent" first tab, the Setup sidebar, 87 use cases, hand-off cards, go deeper, Why, hop-source tags, Quick Config and full-page evidence; none of that may be lost. The lab cannot adopt the standard until `agent-run` does the following.

## Goal
Make `shared/agent-run` carry the three owner amendments to UI-STANDARD (evidence starter, prompt picker dropdown, twice-tall agent column) and the four behaviours the lab needs so that re-showing a finished run, a terminal hold and not-run hops do not misbehave.

## Acceptance criteria (each is a test in `agent-run.test.jsx`, mutation-checked)
1. **No replay for a finished run.** `useRevealedHops({animate:false})` at the moment a new `runKey` starts shows every hop at once (up to a hold) and `playing` is false. `animate` defaults to true. A run the lab has just received animates; picking an old result, switching persona or Mock | Real, or returning from Quick Config does not.
2. **Terminal hold.** `useRevealedHops({holds:"terminal"})` and `EvidenceColumn holds="terminal"`: a `held` hop is shown but does not pause; `held` is false; `done` is true at the end; Replay and Save become available. Default `holds:"pause"` is unchanged.
3. **Not-run hops are not paced.** `verdict:"skip"` hops that follow the hop being revealed appear in the same step (no 650 ms each). The verdict, Replay and Save are not delayed by them.
4. **Decision banner never claims PERMIT for an unknown outcome.** `decision.outcome` other than PERMIT / DENY / HOLD shows a neutral card with the outcome as its word, not "ALLOWED". A lab passes `decision={null}` for a guided or identity-only run.
5. **Prompt picker (amendment 2).** `AgentColumn picker={{ heading, label, groups:[{label, items:[{id,text,title,testId,onPick}]}] }}` renders `What to type` heading plus a native `<select>` with `<optgroup>`s above the composer. Choosing an option calls that item's `onPick()` (send, like a chip click), resets the select, hands focus to the composer. Locked (`aria-disabled`, change ignored) while the agent works. A prompt already used reads "... · tried". Empty `groups` renders nothing.
6. **Evidence starter (amendment 1).** Before the first run (`started` false) the evidence column shows a starter card (`evidence-starter`: kicker "What you will see after the first run" and one tile per `starterCast` actor, default browser, idp, agent, gateway, authorize, mcp, drawn with `actorOf` and the `--lane-*` colours) and, while the run has no hops, a starter line per view (`sequence-starter`, `reel-starter`, `topology-starter`, `tokens-starter`; wording from UI-STANDARD 2c). A view the lab supplies in `viewContent` keeps its own content. The card goes away when the run starts.
7. **Tall column (amendment 3).** At >=900px `.agentcol` is `height:max(840px, calc(200vh - 392px))`, not sticky; the transcript scrolls inside; foot plus composer sit in one `agentcol__dock` that is `position:sticky; bottom:0` so it can never cover the chips. Below 900px nothing changes (content height, scroller capped). Pinned by a CSS test.
8. **Small fixes:** header name falls back to "agent"; `.sdp` height cap is scoped to `.evcol`; Topology gets dark-theme `--xy-*` values; the Jump pill shadow uses `--shadow-ink`.

## Unhappy paths
- Empty `picker.groups`, one empty group, a prompt with no `onPick`: nothing rendered / option disabled, no crash.
- Picker used while a run is in progress or a turn is `working`: ignored, select stays on its placeholder.
- `animate:false` on a run with a hold: stops at the hold (`holds:"pause"`) or reveals it (`holds:"terminal"`).
- `hops` empty with `animate:false`: nothing shown, no timer.
- Reduced motion / test mode: unchanged (instant).
- Hostile text in a prompt or group label: rendered as text.

## Out of scope
Presenter-mode font scaling and the page text-size zoom (lab chrome), any lab, the evidence folder (merged in #734).

## Protected / must not break
The 136 existing agent-run + evidence tests (updated where an amendment changes the contract, with the reason in the test), `agent-run.sha256` regenerated, the README and adoption guide updated, `shared/evidence` untouched.

## Verification plan
`vitest` in `agent-ui-mocks/web` (vendored copies byte-identical to `shared/`), Playwright on the mocks at 1200x700, 1280x720, 1440x900 and 375px, light and dark; then an independent review of the diff before the lab adopts it. Nothing merged without the owner's go (PR #724).
