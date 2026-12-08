# ConsoleViews v2 — shared four-panel console, then Details

**Status:** draft, unmerged. **Owner:** curtismu7.

## Goal and protected behavior

Give labs a shared Console-first shell without replacing the current Agent + Evidence implementation or ConsumerViews' three-view routing. `shared/agent-run/README.md` is the adoption contract, including the exact composer, reveal, details and branding wiring.

## Acceptance criteria

1. Console starts with Request flow, Preset prompts, Chat with **Step beside Send**, Agent activity and Active tokens.
2. A preset invokes `onFill`, not `onAsk`; the visitor edits it if desired, then Send runs it through the lab's existing engine.
3. **Show details** opens the unchanged Agent + Evidence with all five evidence views and the Decision; one slot and persistent agent host preserve mounted agent, conversation, draft and run.
4. `composer.step` calls only the lab's existing reveal controller: an ordinary paused run reveals exactly one entry and sends nothing. Playing, completed, missing and held runs cannot step; a held entry still requires its approval.
5. Evidence never outruns the revealed run. Empty runs, refusals and unreadable/masked tokens show only their recorded evidence; modal details close safely at desktop and mobile sizes.
6. ConsumerViews keeps its existing three-destination API and behavior; Agent + Evidence keeps its full status, positioning and Steps controls.
7. Shared and harness copies match, manifest hashes describe the real files, the production build succeeds and recorded/stubbed Real rendering is tested.

## Unhappy paths

- Empty/no-prompt/no-token runs stay honest; held, denied, error and skipped entries retain their recorded meaning.
- Switching destinations during typing, running or paused reveal never starts another request or loses state.
- Storage unavailable, narrow/stacked layouts, keyboard resizing, external mode/model controls and long draft text keep controls reachable without horizontal page overflow.

## Conflict requiring owner resolution before lab adoption

This handoff's **fill-then-Send** requirement is authoritative here. `docs/specs/2026-12-08-console-then-details.md`, already on `main`, instead says a preset auto-submits (owner wording recorded there). This branch does not silently modify that document or switch behavior. No lab is adopted until the owner selects the standard.

## Out of scope

No lab rollout, Poppy-owned worktree changes, live tenant or external Real verification, deployment, merge, new runtime engine or new credentials. Real remains recorded/stub-tested. The request flow's seven transport hops and the activity's synthetic Answer row are intentionally not the same count.

## Verification and publication

Full harness tests, build, manifest-yielding kit tests, exact-copy checks, isolated browser desktop/mobile flows, and independent review of the committed diff. Commit/push is authorized on `feat/console-views-v2`; publish one draft, unmerged PR and report its head SHA. No deployment or merge.
