# Console external-shell adoption spec

**Status:** draft  **Owner:** curtismu7

## Goal

Let labs with their own persistent application shell adopt the published Console-first kit without duplicating its header or remounting the agent. Record CIMD's verified integration lessons as shared adoption guidance, not CIMD-specific backend behavior.

## Acceptance criteria

1. `ConsoleViews` still owns `ShellBar` by default. With `externalHeader`, it renders no `ShellBar` and reports its current Console/Details desktop and phone controls through `onViewChange(view, extra)`. The reported extra contains kit destination controls only. The surrounding App composes its current lab-owned extras with those controls in its external shell, preventing fed-back recursion/stale destinations and preserving independently changing controlled props such as Story.
2. The existing one-host agent mechanism preserves its mounted agent, controlled draft and run between Console and Details. Step disabled suppression and Console/Details wrappers remain intact.
3. `shared/agent-run` and the mock mirror have identical kit files and updated hashes. Focused and full mock tests and its production build pass.
4. Documentation says ConsoleViews is on main (#1195, with the later #1199 layout correction); ordinary labs vendor it rather than hand-build.
5. Documentation tells labs whose agent must remain mounted on extra workflow routes to own the host above those routes, use a layout-effect placement callback, set `display:none` and `aria-hidden` only for workflow-only pages, and never hide the Console or Details agent with `hideAgent`. Native shell-bar `returnTo` supplies any required sheet link.
6. Documentation requires typed prompts to use Send, presets to publish their controlled fill then dispatch once, no implicit retry, and only recorded evidence/provenance. A local, simulated, failed, refused or real action is identified by its own source and never by the global mode alone.
7. Production mock Chromium checks exercise both header arrangements at desktop and phone sizes, Console-to-Details-and-back draft continuity, lab extras and the controlled Story toggle. Keyboard activation of a kit destination closes the phone sheet and returns focus to its Menu button; arbitrary extra controls retain their previous menu behavior. Lab-specific extra-route visibility gets its own browser proof in CIMD; it is not silently claimed by this shared-kit-only check. Inspect screenshots and report any detector drift separately.

## Unhappy paths

- No legacy Classic or consumer destination is restored by external-header work.
- A lab must not create another `AgentColumn`, layout or composer in its extra routes, nor remount its top-level route host.
- Hidden agents have no visible or keyboard-accessible descendants.
- Empty runs expose no fabricated tokens, actions or success; failed requests preserve drafts and do not resend on Retry.
- Blocked storage, unavailable `/api/info`, dependency or upstream failure keep their existing safe behavior; no live Real operation belongs to this change.

## Out of scope

Lab conversions, relabelling detector WARN/DRIFT as accepted, changes to CIMD's teaching server, fleet re-vendor/deployment, commits, pushes, PRs, merges, tenant operations or claiming other agents' uncommitted Console-review work.
