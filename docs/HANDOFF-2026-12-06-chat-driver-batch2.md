# Handoff: chat-driver sweep, batch 2 (2026-12-06)

Written for: the owner (merge decisions) and the next agent picking up the chat sweep. Previous batch: 2026-12-05 (poppy + wave-3 labs; that batch's poppy/wave-3 ticks are included in this branch's doc updates because they had only lived in a stale working copy). Rules: `~/Development/STANDALONE-RULES.md` (rule 31 is the shared-chat mandate), per-lab steps in `docs/CHAT-DRIVER-SWEEP.md` §4–§6, order/state in `docs/HANDOFF-2026-12-05-chat-driver-todo-for-kimi.md`.

**Owner:** curtismu7. **All six PRs merged 2026-12-06 on the owner's go** (five labs + poppy's tests-PR from batch 1). The building agent (Polaris, this session) built one lab at a time with failing tests first, the shared chat-agent kit vendored byte-for-byte, an independent reviewer subagent on every diff, and the lab-proxy/browser checks.

## 0. State of the world after this batch

| Lab | PR (draft) | Branch tip | Review verdict | CI |
|---|---|---|---|---|
| jit-lab-LAB | none needed | main `723ac55` (#36 merged 12-05) | verified, §5 checks pass | green | (nothing to merge) |
| privilege-google-secrets-LAB | [#16](https://github.com/curtismu7/privilege-google-secrets-LAB/pull/16) | `83219c7` on `chat/agent-driver` | PASS (after 1 P1 fix) | green | **MERGED** |
| progressive-trust-ladder-LAB | [#31](https://github.com/curtismu7/progressive-trust-ladder-LAB/pull/31) | `71c40c7` on `chat/agent-driver` | PASS-with-nits (nits fixed) | merged; only the pre-existing SHELF_URL main failure | **MERGED** |
| privilege-demo-LAB | [#51](https://github.com/curtismu7/privilege-demo-LAB/pull/51) | `7e965dc` on `chat/agent-driver` | PASS (after 2 P1 fixes) | merged; the two pre-existing main failures remain on main | **MERGED** |
| mcp-gateway-lab-LAB | [#39](https://github.com/curtismu7/mcp-gateway-lab-LAB/pull/39) | `45f8584` on `chat/agent-driver` | PASS-with-nits (nits addressed/accepted) | green | **MERGED** |

Worktrees still on disk (safe to remove after merge): `/private/var/folders/mr/z8wwjmr13c30csw2p9btb1q00000gp/T/pgs-chat-wt/`, `…/ptl-chat-wt/`, `…/pdemo-chat-wt/`, `…/mgl-chat-wt/` (and the older `apref-chat-wt/`, `a2a-chat-wt/` from the last batch). All branches are pushed; nothing unpushed.

## 1. What each lab got (one paragraph each)

- **jit-lab** — already done by PR #36 (merged): Agent run is the default tab on the shared agent-run kit. This run only verified it against sweep §5 in the browser through the lab proxy and ticked the row. No new PR.
- **privilege-google-secrets** — chat as the landing tab (Agent first in nav), interpreter over the lab's own `hubs.js` gateway: tools-list, in-scope secret release (custodian), out-of-scope refusal (the product), wrong-key 401 — quoting the gateway's own trace decisions. Every chat beat records a run like the cards do. No live mode exists (PGS_MODE_REAL=1 only enables the switch), so the chat is honest about the key being inert. **No Privilege name changed.**
- **progressive-trust-ladder** — chat first in main; the interpreter drives the SAME session instance the cards drive (signIn/stepUp/transact/requestApproval). **The engine picks the rung** from amount tier + risk floor — the chat sends only the amount and the request (pinned: the same $150 ask is refused pre-sign-in, accepted post). A CIBA ask raises the request onto the phone card; the chat refuses self-approval (the requester never gets `decide`). The fare quote reads the engine's tiers from the session snapshot, not a literal.
- **privilege-demo** (multi-page, effort L) — new `/agent` page, first in nav, ChatPanel first element. `runToolCall` was extracted from `/api/tools/call` and is now the shared door: the chat's one tool calls it on the caller's session, so a chat turn lands in the same per-workspace run record with the same runId/trace/audit rows (pinned). Dot never signs a persona in (401 → pointer to sign-in) and never approves a held call (Approvals page is the decider). The chat's mode is **separate from the lab's mode** (mock|live): keyed on the agent config, meta reports `{ mode, labMode }`. Real model calls go through the netguard: turn-scoped `addAllowedOrigin('https://api.anthropic.com')` + `removeAllowedOrigin` in finally, and the SDK's fetch IS `netguard.fetchImpl`.
- **mcp-gateway-lab** — wave-4 weather-assistant persona added. The interpreter runs the same `evaluateWeatherScope` with the workspace policy and forwards allowed calls to the same mock third-party server; the UC32 reconfigure goes through the same `normalizePolicy` the editor route uses (fail-narrow invariant pinned: no chat path can set a raw allowedState). "Weather in Miami?" reply says the server never saw the call.

Every PR: shared kit vendored byte-for-byte from AI-DEMO-Standalone `89f0fdbe` (ChatPanel pin `fb9ea293`, chatAgent pin `176927e1`) with pin tests on both halves; failing tests first; the lab-proxy browser check; the local gate pasted in the PR; the reviewer verdict posted as a PR comment.

## 2. Review findings the owner should know (all fixed, all test-pinned)

The reviewer subagents caught three P1s across the batch — the process worked:

1. **privilege-google-secrets**: the tools beat recorded `allow` while the gateway 401'd (a false audit row). Fixed: the beat holds the registered key; a test pins the decision, the trace outcomes, and the runs row.
2. **privilege-demo**: the Real branch was unreachable (the gate keyed on the lab's mock|live mode, so `mode() !== 'real'` was always true) — and once fixed, every model call would have been refused (no netguard allowance for the model origin). Fixed: chat mode keyed on agent config (`{ mode, labMode }` in meta); turn-scoped `addAllowedOrigin`/`removeAllowedOrigin` + netguard-fetched SDK. A hermetic Real-path test pins 502 with a throwing fetchImpl stub — no test run ever touches the real Anthropic API.
3. **(Last batch, same pattern) agent-preferences/a2a-lab**: HITL receipt discharge and chat-run observability were promised but not implemented; both now are.

Remaining nits accepted for the owner (each noted in its PR comment): pdemo's turn-scoped allowance is not refcounted (two overlapping Real turns could remove each other's allowance — single-presenter demo); mgl's policy editor can show a stale allowedState after a chat reconfigure until the next scenario run or Reset; README/CHANGELOG chat docs are deferred to a docs pass; the pinned kit rev renders text+run only (steps evidence lights up at the next kit re-vendor).

## 3. Flags for the owner (none blocking the sweep, all pre-existing on main)

1. **The canonical `shared/chat-agent/ChatPanel.jsx` working tree carries uncommitted edits** (Start-over/retry/`title`/`welcome` props, ~153 lines vs the pinned 132) while `shared/chat-agent/chat-agent.sha256` still lists `fb9ea293…`. Until committed or reverted, the canonical's own `shasum -c` is inconsistent and every lab's next re-vendor would pick up a half-migrated kit. All five labs vendored from committed `origin/main` and are internally consistent.
2. **progressive-trust-ladder main CI is red since #25** (Nov 25): compose's `SHELF_URL` default moved to the lab-proxy URL but `server/test/repo.test.js:195` still pins `http://127.0.0.1:4400`. One-line fix, deliberately not mixed into the chat PR.
3. **privilege-demo main CI is red on two pre-existing checks**: the attribution guard trips on commit `61efb78`'s Co-authored-by trailer (history, not the tree), and the web CSS check fails because the #47 pilot dark theme diverged from the moved canonical shared sheet. The chat branch adds no attribution and no stylesheet change.
4. **mcp-gateway-lab small docs/config drift on main**: `web/vite.config.js` dev proxy defaults to 5150 (should be 7670), `scripts/doctor.mjs` message says "7670-5199", duplicate `JsonPane.css` import in `web/src/main.jsx`.

## 4. Suggested next steps for the sweep

Remaining in §1 of the todo (none started, none blocked): obo-lab-LAB and chatgpt-mcp-flow-LAB (wave 4, new personas); pf-privilege-obo-LAB (wave 4, video-pinned Mock only); privilege-semantic-cache-LAB, ciba-approval-sequence-LAB, privilege-model-fallback-LAB (wave 4, converted labs — chat on a `chat/agent-driver` branch); data-protection-LAB, jev-lab-LAB (wave 4); no-tool-no-promise-LAB, hostile-a2a-LAB, hostile-mcp-LAB (decision 4: one chat, both columns); worker-demo-LAB (chat + Armed switch, effort L). Then §2 (wait-for-merge labs) once their blocking PRs land, then §4 (verify-only labs).

Same recipe every time: own worktree off the lab's `origin/main`, failing tests first, vendor the kit from committed AI-DEMO-Standalone main (never the shared working tree), interpreter over the lab's OWN engine functions (never a reimplementation), chat never decides what a person or an engine must decide, browser check through `https://local.ping-devops.com:8443/<lab>/`, independent reviewer on the diff, draft PR, update the two docs rows. Air was unreachable this whole run (`air-test` exit 3) — try it first, fall back to local and say so.

## 5. Merge order (executed 2026-12-06)

Smallest risk first: mcp-gateway-lab #39 and privilege-google-secrets #16 (mock-only, additive) → progressive-trust-ladder #31 (also fixes nothing pre-existing, but lands the e2e scoping) → privilege-demo #51 (largest; carries the runToolCall refactor, so worth a close look at the /api/tools/call contract diff before merging). jit-lab needs nothing. After merging any of these, re-pin the lab submodule in AI-DEMO-Standalone per the family convention.
