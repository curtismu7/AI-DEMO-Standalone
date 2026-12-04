# Handoff: agent-governance-LAB, "Found on Kubernetes (self-hosted sensor)" panel

Written for: the building agent (Kimi Pro, GLM or any other). You work alone and cannot ask questions. **Owner:** curtismu7.
Part of the 2026-12-04 AWS comparison. This item answers **AWS Continuum for agents**. AWS What's New 2026-12, "Introducing AWS Continuum for agents (Gated Preview)", says Continuum finds agents on AWS, Azure and Google Cloud, including unregistered ones, with their identity, permissions, models and tools, and that "Agents running on Amazon EKS are published to AWS Agent Registry for owners to claim". The lab already covers cross-cloud inventory. This adds the Kubernetes case and the claim step.

**Owner decision (2026-12-04): a panel on the Inventory tab, NOT a 14th source.** The thirteen sources are the deck's number and stay pinned.

## The prompt the owner pastes

```
Add the Kubernetes sensor panel to agent-governance-LAB. In curtismu7/AI-DEMO-Standalone, on main, read docs/HANDOFF-2026-12-04-governance-k8s-sensor-panel.md and follow it. Only this lab.
Work in a worktree of curtismu7/agent-governance-LAB on branch feat/k8s-sensor-panel. Open a draft PR and report: PR link, test counts, what works, BLOCKED questions, and the command and URL to see it.
The MacBook Air is not available: do not use air-test. Run npm ci, tests and builds locally, one heavy command at a time, and say in the report that they ran locally.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, Mock only (no live credentials), never merge. Tests first.
```

## 0. What Ping's sensor really reports (source: AI-DEMO2 `privilege/SENSOR-KUBERNETES-GUIDE.md` on `main`; read it, do not copy identifiers from it)

- A Helm daemonset, one pod per node, observing from the kernel (eBPF). It is not in the request path (guide line 29).
- A finding has a **kind** (`llm` or `mcp`), a **label**, and **how it matched**: `comm` (process name, e.g. `llama-server`), `args` (e.g. `python -m mcp_server_...`) or `host-heuristic` (destination host; "coarse", expect more of these than real model calls) (lines 107-121).
- It is attributed to **pod, namespace, node, cluster ID and the labels in `flags.labels`** (default `app`, `team`, `app-id`). Event fields: line 135.
- The docs show **no** service account, RBAC, IAM role, model name or tool list for the observed workload.
- **Evidence level:** the chart is 0.1.11, the behaviour was observed on a Docker host, and it was "not exercised end to end on a live cluster" (line 47); "Not yet seen on our tenant" (line 3). So every sensor field in the panel is labelled **documented (chart 0.1.11), not measured on Kubernetes**.
- The owner or registration step for a sensor finding is **not documented** for Ping. The claim flow in this panel is **lab-illustrated**, and it says so.

## 1. Acceptance criteria (each a check; paste the evidence in the PR)

1. **No pinned count changes.**
   - 13 sources; 23 agents at the first scan, 26 and 29 later; 13 findings; 8 scenarios; 9 tabs; AVAILABILITY has 12 entries (GA 3, Roadmap 5).
   - Delete works on 12 sources and quarantine on 7.
   - Every test in `server/test/` and `web/src/App.test.jsx` that pins these passes **unedited**.
   - `server/test/drift.test.js` (Mock table vs engine) passes. Keep the panel's state out of the snapshot the Mock table is built from, or regenerate with `npm run mock-table` and say why.
2. **The data.** A new `server/src/sensorFindings.js` seeds four findings in one cluster, cluster id `cluster-lab-1`, hosts on `.example`. Business words come from `{{cast}}` tokens in all four verticals (rule 10).
   - **F1:** `mcp` via `args` (`python -m mcp_server_fetch`), namespace `agents`, labels `app`/`team`. Unowned.
   - **F2:** `llm` via `comm` (`llama-server`), namespace `ml`. Unowned. Lab overlay: its service account is bound to `cluster-admin`.
   - **F3:** `llm` via `host-heuristic` (destination `llm-provider.example`), namespace `agents`. Unowned. It carries the "coarse match" note.
   - **F4:** a pod whose `app-id` label matches an agent already in the inventory. It shows "Already in inventory: <name>" and needs no claim.
3. **Two layers, two labels.**
   - Sensor fields (kind, match, process or host, pod, namespace, node, cluster, labels) carry **"documented, chart 0.1.11, not measured on Kubernetes"**.
   - Lab overlay fields (service account, its role binding, the "excessive access" flag) carry **"lab-invented: the sensor does not report this"**.

   A test checks both label strings per field.
4. **Excessive access.** F2 is flagged "Excessive access (lab-invented): bound to cluster-admin". The flag uses the lab's status chip (a word plus a shape), and red only if it is a deny.
5. **Claim to the registry (lab-illustrated).** This reuses the engine's proposal rules (`server/src/engine.js` `propose`/`decide`/`execute`), with a new proposal kind `claim-sensor-finding` on a finding id:
   - Any cast person with role custodian may propose themselves. An admin decides, never the proposer. An already-decided or changed finding is refused or `stale`, as the existing kinds are.
   - After execute, the finding shows **Registered**, with its custodian, and an "Agent Registry entry (lab)" line.
   - It does **not** join the 13-source inventory or change `summary`.
   - Tests: propose, approve, execute; self-approval refused; a non-custodian proposing gets 403 `not_allowed`; deny then approve refused; F4 cannot be claimed.
6. **Modes.**
   - In **Live (simulated)** the claim works.
   - In **Mock (tables)** the panel shows the seeded findings read-only, and the claim is disabled with the lab's existing Mock reason (follow how the other write tabs do it).
   - In **Privilege (Real, read-only)** the panel shows one line instead of data: "Not read in Real: this lab reads applications, pacpolicys and tagpolicys only; sensor findings are not read."
   - Routes answer `{error, message}` JSON, never HTML.
7. **The AWS comparison line** in the panel's details: "AWS Continuum for agents (gated preview, 2026-12) maps EKS agents' identity, permissions, models and tools and publishes them to AWS Agent Registry for owners to claim. Ping's sensor documents pod, namespace, labels and kind; the other columns here are lab-invented." Source named. Test on the string.
8. **Wording kept honest elsewhere.** AVAILABILITY `Shadow AI Discovery with Agent Privilege` stays "Roadmap (Q4 2026) … Not modelled". Add one README sentence: the panel shows the Self-Hosted Agents sensor's documented findings, not that roadmap item. Then regenerate the talk track and content pack with the lab's generators (`docs/talk-track.md` is generated; `scripts/content-pack.test.mjs` fails when stale).
9. **Final UI standard kept.** The lab is converted (`docs/FINAL-UI-CONVERSION.md`).
   - Palette tokens only, no new runtime package, no edits to vendored files (`scripts/check-ui-standard.sh` passes).
   - A selection is a neutral fill plus a red underline; status is a word plus a shape; wide evidence scrolls in its own region; text is inert.
   - Run the conversion's verification for the **Inventory tab** (1600/1280/900/768/375 × light/dark, axe, no overflow) and paste the result. Run `check-ui-patterns`.
10. Run `npm test` in the worktree (locally, no Air) and paste the counts; the PR's CI is the full proof. Run `npm run doctor`. Take browser screenshots of the panel, a claim end to end in Live (simulated), and Mock read-only (in `$TMPDIR`, never the repo).

## 2. Unhappy paths (each a test)
- Claim on an unknown finding id: 404 JSON. A claim body over the size cap, or with control or bidi characters: refused and rendered inert.
- Reset restores all four findings to their seeded state.
- A vertical switch re-seeds the findings with that vertical's cast and keeps the four ids.
- Two proposals for one finding: the second is refused while the first is open.

## 3. Rules
- Rulebook first: `/Users/cmuir/Development/STANDALONE-RULES.md`. The lab's `CLAUDE.md` and `docs/FINAL-UI-CONVERSION.md`.
- Never edit vendored files (TopMenu, ModeModal, diagram-kit, FloatingDialog, JsonPane, standalone-ui.css, th-bridge.css, ShelfLink and anything with a `.sha256` pin).
- Never read or copy values from `.env` or from the AI-DEMO2 sensor docs' environment file (audiences, ids). Read the guide for behaviour only.
- **No Air (owner, 2026-12-04): the MacBook Air is not available.** Do not use `air-test`. Run `npm ci`, tests and builds locally, one heavy command at a time (this Mac is short of memory; check `uptime` first and wait if the load is above 60). Say in the report that they ran locally.
- Worktrees only, explicit staging, no AI attribution, GitHub account `curtismu7`.
- Add a dated note with the PR link to the lab's row in `~/Development/UI-STANDARD-STATUS.md`. It stays converted.
- No Privilege object is created or renamed.

## 4. Out of scope
A 14th source; a new tab; a new scenario; real cluster access; a Real read of sensor findings; changing the deck's numbers or the AVAILABILITY table.
