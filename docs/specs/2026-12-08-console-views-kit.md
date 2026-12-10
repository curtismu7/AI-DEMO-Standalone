# ConsoleViews v2 — shared four-panel console, then Details

**Status:** owner update in progress, draft PR #1195, unmerged. **Owner:** curtismu7.

## Goal and protected behavior

Give labs the required shared Console-first shell without replacing the current Agent + Evidence implementation or ConsumerViews' three-view routing. `shared/agent-run/README.md` is the adoption contract, including the exact composer, reveal, details and branding wiring.

## Acceptance criteria (owner update, 2026-12-08)

1. Console starts with the title and explanation, four numbered steps, the collapsed API guide, Request flow, Preset prompts, Chat with **Step beside Send**, Agent activity and Active tokens.
2. A preset invokes `onFill(text)` then `onAsk(text)` immediately; used presets remain highlighted. (Amended 2026-12-10: the visitor must see the words typed before the send, criterion 21 of the final UI standard. Until the kit types, a lab passes no `onFill` and types inside `onAsk`.) A typed prompt runs only when the visitor presses Send.
3. **Show details** opens the unchanged Agent + Evidence with all five evidence views and the Decision; one slot and persistent agent host preserve mounted agent, conversation, draft and run.
4. `composer.step` calls only the lab's existing reveal controller: an ordinary paused run reveals exactly one entry and sends nothing. Playing, completed, missing and held runs cannot step; trailing skips alone do not enable it.
5. Activity has separately labelled Request and Response sections/disclosures. Activity and token panels collapse and resize by keyboard and pointer; the existing diagram and column resizing remain intact.
6. Active tokens and their pop-out use the shared `TokensView`/`RawToken`, never a lab-specific viewer.
7. `.agentcol__dock` never receives an `overflow` or fixed `max-height`, protecting Jump to latest.
8. The Ping Identity light shell stays usable in light/dark and compact layouts; Console is the default. Shared/evidence mirrors remain pinned and an independently reviewed diff stays in one unmerged draft PR.

## Unhappy paths

- Empty run, prompts or tokens: explicit empty states, never fabricated evidence. Missing teaching copy gets a generic four-step explanation, not invented protocol details.
- Missing or invalid storage: safe sizing defaults; the host and conversation remain mounted.
- Busy: neither preset callback runs. Step disabled/held: no callback or send.
- Missing request or response evidence: its own section states that fact without borrowing or inventing another response.
- Repeated used presets remain available; equivalent array renders preserve disclosures and real run changes close stale details.

## Out of scope

Lab rollout, live Real tenant checks, deployments, merges and modifications to other labs or Poppy-owned worktrees. No new runtime engine or credentials. Recorded/stubbed Real rendering remains the verification boundary.

## Resolved standard conflict

Owner update 2026-12-08 and the now-merged `docs/specs/2026-12-08-console-then-details.md` require immediate preset submit. This replaces this kit's earlier fill-only exception; the old conflict disclosure is removed.

## Verification and publication

Full harness tests, build, manifest-yielding kit tests, exact-copy checks, isolated browser desktop/mobile flows, and independent review of the committed diff. Commit/push is authorized on `feat/console-views-v2`; update draft PR #1195 and report its new head SHA. No deployment or merge.
