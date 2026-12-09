# Console external host under StrictMode

**Owner/date:** curtismu7 / 2026-12-09
**Scope:** shared `ConsoleFrame` and `AgentColumn` external-host cleanup only; downstream id-jag PR #54 consumes the merged repair.

## Problem and acceptance criteria

React 18 development StrictMode runs effect cleanup and setup again without a real unmount. Removing an external portal host in a passive-only cleanup can leave it detached because an unchanged slot callback ref does not fire again.

- A `<StrictMode>` regression test must fail before the repair and then keep the same Chat/draft and Agent + Evidence layout attached through Console/Details navigation.
- `AgentColumn`'s equivalent home/pop-out host is covered by the same StrictMode/real-unmount regression test; its existing layout effect already reattaches correctly, so its source stays unchanged.
- Real unmount and destination changes still remove/move the host; the agent React tree is not remounted.
- Existing Console and AgentColumn tests pass unchanged.

## Unhappy paths

Empty slots, home ↔ pop-out moves and real unmount retain existing behavior. No duplicate host, API request or agent run is introduced.

## Out of scope

No consumer redesign, local vendored-source workaround, new dependencies, live tenant calls, deployment or app restart.

## Verification

Failing-first focused test, focused green test, Air-run shared suites, independent exact-diff review and exact-head CI. id-jag then re-vendors the merged files and adds a development-StrictMode browser check.
