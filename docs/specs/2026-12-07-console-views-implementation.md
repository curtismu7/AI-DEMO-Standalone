# ConsoleViews implementation spec

**Status:** layout amended 2026-12-08 · **Owner:** curtismu7 · **Contract:** `2026-12-07-console-first-standard.md`

The Agent + Decision layout and collapsed supporting panels in `2026-12-08-agent-decision-console.md` supersede the earlier diagram-led visual emphasis. The one-agent, evidence and mode contracts below remain.

## Goal
Add the shared Console-first view wiring, then convert Poppy without remounting its agent, changing Details, or losing Classic. A lab supplies its run/reveal state and data, never Console markup or styling.

## Acceptance criteria
1. Default Console; `?details=1` / `?classic=1`; per-lab session memory visited in a mocked DOM test.
2. One AgentColumn element stays mounted across Console, Details and Classic without a send/request on navigation.
3. The supplied graph renders only real hops; revealed edges differ from unrevealed edges, a refusal is explicit and names the supplied decision reason/policy, no runs are invented.
4. The supplied categories drive prompt buttons; prompt categories are never synthesized.
5. Trace and Active tokens use the same run record, expand inline, and have pop-outs with real requests/responses and decoded token header, claims and raw text; Mock is explicit, missing tokens is meaningful text.
6. Step calls the provided reveal's `stepForward`, not `onAsk`, and is inactive without a real next step.
7. Existing Start over, reload and mode contracts are unchanged and covered in Poppy. Shared Console styles meet its named palette, scoped to `.console-view`, responsive in light/dark at desktop and 375px.

## Unhappy paths
- No run: diagram, trace, prompts and token panels remain labelled and meaningful; no fake values.
- Refusal and very long reason: marked node and text wrap.
- Storage blocked/unrecognised values: Console default remains usable.
- No complete token or no WebCrypto: no fabricated decoded value; raw-redacted/secret data never generated.
- Step during an active reveal or at the end: unavailable, with no send.

## Out of scope
Changing `ConsumerViews` visuals, Details, lab run protocols, live Real calls, tenant/gateway objects, credentials and merge/deployment. No new dependency solely for Console.

## Protected
`AgentRunLayout` agent placement, one chat-run conversation, existing useChatResume safe-redaction, mode honesty, Poppy sign-in and recording paths.

## Verification plan
Focused kit red/green tests plus package/standard checks; kit exact-diff review and draft PR. Vendor exact kit commit into Poppy; Mock plus independently stubbed guided/Claude Real regressions; full gate, build, docs, pin/security checks, isolated Docker Mock boot; Playwright browser matrix and exact-diff reviews on both PRs. No merge/pin PR or deployment. The Poppy PR records its temporary kit SHA and needs re-vendor after the kit is merged.
