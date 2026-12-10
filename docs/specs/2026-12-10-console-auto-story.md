# Console auto-Story spec

**Status:** draft  **Owner:** curtismu7  **Tier:** 2

## Goal
Give the shared Console-first kit the canonical generated Story walk, without splitting it from the existing mock engine or moving an agent into a second React tree. Console is auto-Story's `site` destination and Details is its evidence destination.

## Acceptance criteria
1. `ConsoleViews` accepts the same `story` data contract as `ConsumerViews`; tagged prompts, `site.story`, send, hold, run hops and known Mock/Real mode reach the unmodified `useAutoStory` host.
2. Both embedded and external shells receive one generated Demo | Story control; external shells receive it through `onViewChange` and never nest the emitted destination controls.
3. A generated Story opens on Console (`?story=1` included), changes only Console/Details, and Exit restores its starting view without sending again. A consumer without the `story` prop keeps the legacy `?story=1` Details view and its outer Story control.
4. The assistant bubble can target Console's actual mounted AgentColumn. Mock Play answers a hold only through the supplied `answerHold`; unknown mode prevents startup; omitted hold resolution stays pending.
5. Canonical kit tests and HITL's browser walk demonstrate permit, Mock approval and refusal while preserving the mounted agent, draft and run.

## Unhappy paths
- No `story` prop: no Story control or host.
- `/api/info` not read: `modeKnown:false` prevents startup.
- Real mode: Play never approves a hold; a mode change exits.
- A view switch or exit: no prompt or approval is replayed.
- An adapter keeps an accepted approval held through its one retry: refresh that run's resolved hops on busy-to-idle; once its approval Beat closes, target only a newly created retry answer, never an older prompt's answer. Do not count another run or fall back once the hold is released.

## Protected / out of scope
No diagram implementation or styling change, no change to the real gateway path, no lab-specific decision logic in the kit, no legacy handwritten Story adapter. Shared files are edited only in their canonical package, then pinned and re-vendored.

## Verification plan
Run focused Console auto-Story integration and existing Console tests on Node 26, re-pin the affected packages, then run the consumer build. Independently review the exact committed diff before merge; any deployment waits for owner approval in the lab conversation.
