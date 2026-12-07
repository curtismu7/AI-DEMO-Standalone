# Agent composer actions spec

**Status:** implemented in the Model Armor consumer; independent review passed; owner approval pending  **Owner:** Curtis Muir  **Tier:** 2

## Goal
Let a lab put its own action immediately beside Send inside the shared composer's form, without editing the lab's vendored agent-run copy. Model Armor will use this for Clear demo.

## Acceptance criteria
1. `composer.actions` is an optional React node rendered after Send, inside the chat form; no actions means byte-compatible behavior and markup structure for existing consumers.
2. The supplied control remains a native keyboard-operable action, participates in normal responsive flex layout, and shares the composer's `busy` lock while Send/Run is held or running. Its `aria-disabled` and described reason stay keyboard/screen-reader discoverable; a lab-supplied native `disabled` still wins.
3. The existing text/history/send behavior and run composer are unchanged. The shared kit test suite proves the slot, keyboard click, busy behavior and no-slot compatibility.

## Unhappy paths
- No actions: no extra element.
- Busy/held: the kit keeps the action focusable with `aria-disabled` and its described reason, and suppresses activation without overriding a consumer's own native `disabled`.
- Narrow viewport: the existing flex layout wraps actions rather than overflowing.

## Out of scope
A Clear/reset implementation in the shared kit, per-lab styling, changing an existing consumer, or overriding an action's own disabled handler.

## Protected / verification
Only `shared/agent-run/AgentColumn.jsx`, its tests/docs/pin change. Run the kit component tests with the approved local lab harness; independent review covers the exact shared diff before merge.
