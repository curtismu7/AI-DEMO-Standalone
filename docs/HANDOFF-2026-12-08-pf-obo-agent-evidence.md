# Handoff: move pf-privilege-obo-LAB to the Agent + Evidence standard, phase 1 (2026-12-08)

Written for: the building agent (Kimi Pro in opencode). You work alone and cannot ask questions. Where a rule says "stop", write `BLOCKED: <question>` and continue with what does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-08: "we will re-record later. need to migrate to new ui first", then "start phase 1".

**Tier 2.** Tests first, the lab's local gate pasted in the PR, an independent review of the diff. Never merge.

**Rules:** follow `docs/HANDOFF-TEMPLATE.md` (sections 1, 1a, 3) and `docs/HANDOFF-2026-12-06-agent-evidence-sweep.md` (steps and checks for one app). Where this page differs from them, this page wins.

## Differences from the sweep handoff

1. **The sweep's start gates (section 0, tracker rows 4b/6/7) do not block this lab.** The owner told us to start. Claim the tracker row as usual.
2. **Phase 1 only:** the shared Agent column (a chat) beside the shared Evidence column, as the landing view, from the kit on AI-DEMO-Standalone `main`. **Do not build or vendor a Console view or ConsumerViews** (template rule 17 is deferred to phase 2, waiting for the Agent + Decision kit, `docs/specs/2026-12-08-agent-decision-console.md`; PR #1162 is not final).
3. **The video:** it will be re-recorded later, so the "video-pinned" note in the tracker no longer protects the old screens. Do not record, and do not edit `video/take.py` or files under `video/releases`. Story mode must still work on the new page; change `video/captions.md` only as far as Story needs, and list those changes in the PR.

## What the chat must cover

- The three OBO flows, in Mock and Real: Agent-side (Pass Agent Token), Gateway OBO (one token), Two tokens (`X-Actor-Token`), each with its refusal control (made-up token 401; garbage actor 502).
- Every existing Mock scenario stays reachable as a prompt in the one All prompts drop-down.
- Evidence shows the real hops of the run: sign-in, token exchange, actor grant, gateway, backend, with tokens as the lab shows them today. The honesty rules in the lab's `CLAUDE.md` still hold (Real gateway checks are `inferred`; no invented log rows; refusal is not an error).
- Add no model, key or `.env` variable. A prompt picks the flow deterministically, and the page says so. If the standard cannot be met without a model, write BLOCKED.
- Teaching text, the Issues cards, the steps and the talk track move to other tabs; they are not deleted.

## Real mode

Door `lab-obo-pf` (and the agent door the lab's settings name). Change no Privilege or PingFederate object. Your runs are Mock or stubbed. Real keeps working through the same `oboReal.js` calls and `PFO_*` settings.

**Make stubs match the live gateway.** For the garbage actor the live reply is HTTP 502, `text/plain; charset=utf-8`, body `backend token exchange failed\n`. Do not invent other gateway replies; label any made-up fixture as made up.

## Done

One PR in `curtismu7/pf-privilege-obo-LAB`, branch `feat/agent-evidence`, ready, green, not merged. Full tests, build, doctor and the sweep handoff's checks pasted. Build the image and run it yourself in Mock with no env file. Browser pass at 1600px and 375px, light and dark: read the screenshots, and **measure** that diagram nodes sit inside their panels at both widths and after resizing (a 375px diagram shipped empty on 2026-12-08 after a "passed" check). The PR body carries the `Real:` line, `Doors for the owner:` and a Real check section.
