# Rollout: one prompt drop-down, pick fills the box, reply shows the result

The rule is criterion 21 in `docs/specs/2026-11-29-final-ui-standard.md` (owner, 2026-12-08). Worked example: privilege-model-armor-LAB#33 (`AgentPage.jsx`, `server/src/bookings.js`, `chatAgent.test.jsx`).

## Step 1: kit first (one `shared/agent-run` PR)

- `AgentColumn` Picker: the keyboard hint says "Press Enter to run": change to "Press Enter to put it in the box". Default option label and the header comments stop saying a pick sends. README lines on the picker and its keyboard rule follow.
- Add `picker.fill`: the kit puts the item's text in the composer (controlled or not), so a lab needs no `onPick` of its own. Without this, a lab with an uncontrolled composer cannot fill the box.
- `scripts/check-chat-agents.mjs` still asks for Try one chips: drop that, and report a `chips=` prop on an agent column.
- `shared/story`: run `tools/walk.py` on one lab to confirm Play for me still sends.
- Console view (#1162) and `ConsumerStarter`: starter prompt buttons send at once today. Apply the same fill rule in #1162; the consumer view is being replaced, so do not change it.

## Step 2: each lab (one PR each)

1. Re-vendor `shared/agent-run` with its pins.
2. Remove `chips`; move any prompt only the chips had into the drop-down.
3. Switch the picker to fill.
4. Send every offered prompt once in Mock and read the reply. Fix replies that do not show what was asked for. For Real, stub-test, and check the agent route offers every tool the prompts need (a hosted bridge may filter tool names).
5. Tests as criterion 21 names them; browser check; update the lab's row in `~/Development/UI-STANDARD-STATUS.md`.

## Labs affected

Measured 2026-12-08 on each local checkout's `origin/main`, by `chips=` / `picker=` props outside the kit. Labs not checked out here, and open conversion PRs, are not covered: re-measure before each wave.

| Wave | Labs | Work |
|---|---|---|
| 0 | privilege-model-armor-LAB | Done in #33 (replaces #32) |
| 1: chips and drop-down, conversion record | agent-session-guard, cedar-in-privilege, hitl-mfa-lab, jit-lab, poppy-demo, poppy-agent-tester, recognize | Full step 2 |
| 2: chips and drop-down, no record | coding-agents, mcp-elicitation, verify-transactions | Full step 2 |
| 3: drop-down only | pingair-agent-governance, customer-agent, privilege-gateway-client | Steps 1, 3, 4, 5 |
| 4: chips only | delegation-lab, ai-guard-demo | Build the drop-down, then step 2 |
| Check by hand | pingair-airline, ai-demo-standalone, muse (own chat UI) | Agent column or own chat with no matching prop |

Pilot hitl-mfa-lab after step 1; start the rest when the owner has seen it.
