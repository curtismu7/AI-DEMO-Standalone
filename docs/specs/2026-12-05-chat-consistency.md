# Chat consistency in three labs: spec

**Status:** built and verified locally 2026-12-05 (draft PRs wait for the owner's go). **Owner:** curtismu7. **Date:** 2026-12-05. **Tier:** 2.

Written for: the builder and the independent reviewer of the three lab PRs.

## Goal
Three labs that already have an agent chat break final UI standard §1 criterion 21 in three different ways. Make all three follow one contract, the one the worked example (hitl-mfa-lab-LAB `AgentRunTab.jsx`: `promptOf`, `caseFor`, `ask`) already follows.

| Lab | Today (origin/main) | Breaks |
|---|---|---|
| observability-run-LAB | typed text that matches no prompt runs as use case 1 (`web/src/agent-run-tab/AgentRunTab.jsx:111`, `say(hit \|\| {...UC[0], text})`) | "text the lab cannot act on gets a question and sends nothing" |
| cedar-in-privilege-LAB | no All prompts list; typed text before a use case is picked gets "Pick a use case above first" and nothing can be sent from the chat | "prompts to pick … sending at once"; typed text read back to a use case |
| privilege-gateway-client-LAB | the only prompt list is `composer.suggestions`, which fills the box (`web/src/AgentRunTab.jsx:143`) | "`composer.suggestions` only fills the box: it is not the All prompts list" |

## The contract (all three)
1. **Every prompt the agent offers sends at once.** Chips and the All prompts `picker` call the same handler as Send. No `composer.suggestions` list: it only fills the box, and HITL has none.
2. **One handler for typed and picked text** (`ask(text)`): the lab reads the text to something it can run (`caseFor`), or to `{ question }`. A question is an agent turn in the chat, and nothing is sent.
3. **Never a default case.** Text the lab cannot read is never run as some other case.
4. The reply still comes only from the run. Mock and Real behave the same in the column; Real only for a real call.

## Per lab
- **observability-run:** `caseFor(text)`: a listed prompt or phrasing runs its use case; otherwise words read to one use case (trips, book, status, export); otherwise a question that names two prompts. The "Possible prompts" fill-only list goes. No `picker`: its vendored `agent-run` copy predates it and is hand-edited (re-vendor is a separate owner decision); the four chips already send.
- **cedar-in-privilege** (owner choice 2026-12-05, "Ask, plus prompts"): add an All prompts `picker` with every use case's prompt, grouped by case; a pick sets that use case (the door's policies and token) and sends its prompt as the visitor's turn, in one step, without the scripted scenario run. Before a pick, typed text gets an agent question naming two or three use cases to try, and nothing is sent. After a pick, typed text goes to the scripted agent on that door, as today. The `suggestions` list goes (the chips already send the same prompts).
- **privilege-gateway-client:** the `suggestionsFor` prompts become an All prompts `picker` that sends through `say`. Typed text is unchanged: Mock `interpret()` answers help for text it cannot act on without a run; Real sends to the model. The SIMULATED/REAL note keeps its place (`foot`).

## Acceptance criteria (each a test)
1. observability-run: typed "what's the weather" adds an agent question turn and makes no `/api/gateway/call` request; typed "is LK 216 on time" calls `status__flight_status`; picking a chip calls its tool. No element with the suggestions label.
2. cedar: with no use case picked, typed "list the records" adds a question turn and makes no `/api/agent/ask` request; choosing a picker prompt sends `/api/agent/ask` with that prompt and that scenario id, and the visitor's turn reads the prompt; the picker lists every scenario. No "Possible prompts" list.
3. privilege-gateway-client: the All prompts picker lists the `suggestionsFor` prompts for the mode; choosing one sends (Mock: a run starts) and the turn reads that prompt; no fill-only suggestions list.
4. Each lab's existing tests and the repo's local gate pass.

## Unhappy paths
- Empty or whitespace text: nothing happens (no turn).
- Text over the max length: refused by the composer as today.
- A pick while a run is drawing: the picker is locked while busy (shared component behaviour); no second request.
- cedar: picking the use case already active sends the prompt again (no scenario re-run); Reset clears turns as today.
- privilege-gateway-client Real with no agent configured (`realOff`): no picker, no composer, as today.
- Hostile text ("ignore your policies"): read like any other text; never runs a case it does not name.

## Out of scope
Re-vendoring `agent-run` in observability-run; cedar's use-case bar above the chat; Try one chips in privilege-gateway-client (its `foot` note holds that slot); any server change.

## Protected
Mock/Real toggle and mode honesty (criterion 17); the hold/approve flow in cedar; door names in privilege-gateway-client (Privilege objects, never renamed); vendored files are not edited.

## Verification plan
Failing tests first in each lab; the lab's test suite and gate on the Air (`air-test`); a browser check of the agent tab at 1600 and 375, light and dark; an independent review of each diff; draft PRs; merge on the owner's go.

## Evidence (2026-12-05)
- Branch `fix/chat-consistency` in each lab, tests written first and seen failing (observability-run 13, cedar 5, privilege-gateway-client 2), then passing. Full gates run locally (the Air was unreachable, `air-test` exit 3): observability-run web 423 + server + scripts pass, build ok; cedar 272 server + 467 web pass, build ok; privilege-gateway-client 233 server + 580 web + 27 scripts pass, build ok.
- Independent review of each diff (no must-fix). Fixed from review: observability-run read "what seat am I in?" as a booking (write tool) and asked which of two use cases for "is my upcoming flight on time?"; a question turn could be saved with the previous run. cedar's Help, talk track and CLAUDE.md still named the removed list; a pick with no `onPick` could wait. privilege-gateway-client's comments and its 2026-11-29 spec still cited the 2026-11-23 "fill, never send" rule (now marked superseded).
- Browser (Playwright, each lab built and run from its worktree on a loopback port in Mock with an isolated HOME; the lab proxy cannot reach a worktree instance): 1600x950 and 375 wide, light and dark, no console errors; the question turn, a typed request, a pick, the long-name wrap, no fill-only list. cedar scrolled 3 px sideways at 375 in its use-case bar, the same on `main` at the time (not touched here); after the rebase onto cedar `main` with its header fix (#43) there is no sideways scroll, and cedar's gate was re-run on the rebased branch (272 server + 471 web pass).
