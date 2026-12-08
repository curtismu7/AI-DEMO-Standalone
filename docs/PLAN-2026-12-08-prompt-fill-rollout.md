> **Current standard (owner, 2026-12-08):** every lab opens on the **Console**; **Show details** opens **Agent + Evidence** (`docs/specs/2026-12-08-console-then-details.md`). Where this page says otherwise about layout, the standard wins.

# Rollout: one prompt drop-down, a pick fills and sends, reply shows the result

The rule is criterion 21 in `docs/specs/2026-11-29-final-ui-standard.md` (owner, 2026-12-08). Worked example: privilege-model-armor-LAB#33 (`AgentPage.jsx`, `server/src/bookings.js`, `chatAgent.test.jsx`).

## Step 1: kit first (one `shared/agent-run` PR)

- **Fill and send (owner, 2026-12-08, replaces fill-only).** `picker.fillInput` (#1166) fills and does **not** send, so no lab adopts it as it stands. Change it in the kit to send after the words have landed (about 600 ms), called off if the box is edited or cleared; the hint keeps "Press Enter to run".
- The kit does the send, so a lab needs no timer of its own, with a controlled or uncontrolled composer.
- `scripts/check-chat-agents.mjs` no longer asks for Try one chips: fleet scans report pending `chips=` migrations as `chipsNote`; a targeted `--lab` run enforces the retired prop without inheriting a separate hand-rolled-chat waiver.
- `shared/story`: run `tools/walk.py` on one lab to confirm Play for me still sends.
- Console presets follow the same rule (`docs/specs/2026-12-08-console-then-details.md`).

## Step 2: each lab (one PR each)

1. Re-vendor `shared/agent-run` with its pins.
2. Remove `chips`; move any prompt only the chips had into the drop-down.
3. Switch the picker to the kit's fill-and-send once it is merged.
4. Send every offered prompt once in Mock and read the reply. Fix replies that do not show what was asked for. For Real, stub-test, and check the agent route offers every tool the prompts need (a hosted bridge may filter tool names).
5. Tests as criterion 21 names them; browser check; update the lab's row in `~/Development/UI-STANDARD-STATUS.md`.

## Labs affected

Measured 2026-12-08 on each local checkout's `origin/main`, by `chips=` / `picker=` props outside the kit. Labs not checked out here, and open conversion PRs, are not covered: re-measure before each wave.

| Wave | Labs | Work |
|---|---|---|
| 0 | privilege-model-armor-LAB | #33 merged; fill-and-send in privilege-model-armor-LAB#36 (its own timer until the kit has it) |
| 1: chips and drop-down, conversion record | agent-session-guard, cedar-in-privilege, hitl-mfa-lab, jit-lab, poppy-demo, poppy-agent-tester, recognize | Full step 2 |
| 2: chips and drop-down, no record | coding-agents, mcp-elicitation, verify-transactions | Full step 2 |
| 3: drop-down only | pingair-agent-governance, customer-agent, privilege-gateway-client | Steps 1, 3, 4, 5 |
| 4: chips only | delegation-lab, ai-guard-demo | Build the drop-down, then step 2 |
| Check by hand | pingair-airline, ai-demo-standalone, muse (own chat UI) | Agent column or own chat with no matching prop |

Pilot hitl-mfa-lab after step 1; start the rest when the owner has seen it.
