# New UI, doc 2 of 3: sweep ALL apps

Written for: the building agent (Kimi Pro, GLM or any other). You work alone and cannot ask questions. **Owner:** curtismu7. One app is doc 1: [`NEW-UI-1-ONE-APP.md`](NEW-UI-1-ONE-APP.md). The components are [`NEW-UI-0-BUILD-COMPONENTS.md`](NEW-UI-0-BUILD-COMPONENTS.md). A sweep is doc 1 section 4 repeated, one app at a time, with the same result as converting each alone.

## The prompt the owner pastes

```
Sweep the Ping demo apps to the new UI. In curtismu7/AI-DEMO-Standalone, on main, read docs/NEW-UI-2-SWEEP.md and follow it.
List: <all | the app names>. Batch: <3 for the first run, then 10>.
One app at a time. Never build a shared piece in a sweep. Stop at the end of the batch and report.
You cannot ask questions: write a BLOCKED row with the question and go to the next app.
GitHub account curtismu7 only, no AI attribution, own worktrees, explicit staging, never force-push, never edit a vendored copy, Mock only, never merge. Tests first.
```

## 1. Do not start until all four are true

1. **The components are on `main`.** The check in doc 1 section 3 prints `built` for every line.
2. **One app is finished and the owner approved how it looks** (HITL first).
3. **No open PR in the meta repo touches `shared/standalone-ui.css`, `top-menu`, `mode-modal`, `agent-run`, `evidence` or `diagram-kit`.** An open `shared/story` PR parks the Story step only.
4. **No fleet re-vendor is running:** no open `palette-rollout-*` or `palette-pins-*` PR.

If one is false, write which, and stop. Nothing is changed.

## 2. Order

1. `customer-agent-LAB` (the second pilot), then apps with an agent run **and** Story.
2. Other apps with an agent run.
3. Apps with a business story and no agent run.
4. Everything else.

Alphabetical inside a group. Decide the group from the files, never from the name. If the owner gave a list, keep only those.

**First batch is 3 apps, one from each of groups 1, 3 and 4.** Stop and report, so the owner can look before the rest. Then batches of the size in the prompt.

## 3. Before each app, give it one state

| State | When | Do |
|---|---|---|
| `full` | no `docs/FINAL-UI-CONVERSION.md` | doc 1 section 4 |
| `partial` | a record with parked lines | finish the parked lines that are now possible |
| `refresh` | a record, but shared files have moved | copy, re-pin, check the new rules |
| `current` | a record, nothing behind, nothing parked | skip |
| `in-flight` | someone's open PR, branch or uncommitted work touches the same files | skip, report |
| `blocked` | a hand-edited shared file, a held app, red for a reason not in doc 1 section 6, or a question only the owner answers | skip, report the question |
| `skipped` | not checked out, archived, or not in the list | report |

Known: `ai-guard-demo-LAB` hand-vendored its stylesheet (`blocked`). `observability-run-LAB` edited its agent-run copy (`blocked`). AI-DEMO2 is not part of a sweep. An app pinned by a released video is converted in Mock only and never re-recorded.

## 4. For each app

1. Set the state. Write its row.
2. Its own worktree and branch `final-ui/convert`, from its `origin/main`.
3. Doc 1 section 4 (B0 to B11), from shared `origin/main` only.
4. Doc 1 section 5, all of it. **A grep is not a page.** Two apps were once reported done because their data said AirGuard and no page showed it.
5. Draft PR titled `final-ui: convert <app>`; first line `NOT COMPLETE` if anything is parked. Save the diff for the owner's reviewer. Complete doc 1 section 7: a durable lesson updates the standard in a separate meta-repo draft PR with evidence, or report "no new durable lesson"; never mix shared-code or standard changes into the lab PR.
6. Stop your server by the PID you recorded, remove your worktree, finish the row. Only then the next app.

**Flow stays off** (Sequence is the default) in every app except HITL, unless the prompt names the app.
**Never two apps at once**, and check the load first (`uptime`): above 60, wait up to 30 minutes, then go on and note it. This Mac is shared with other agents and more than 100 running containers.
**Never** start, stop, rebuild or restart a container, or press Start in the Demo Shelf.

## 5. A problem in the shared pieces

If the same shared file causes a failure in two apps, it is a shared defect. Do not work around it in an app and do not fix it in the sweep. Stop the batch and report: the file, the two apps, the failing check, the smallest example.

## 6. Stop the whole sweep when

- the batch is done;
- section 5 happened;
- the meta repo's `main` changes under `shared/`, or goes red for a reason not in doc 1 section 6;
- `git` or `gh` sign-in fails, or the active account is not `curtismu7`;
- disk space is under 20 GB.

A single blocked app never stops the sweep.

## 7. The report

One file, outside the repo: `~/Development/sweep-reports/new-ui-sweep-<yyyy-mm-dd>.md`. Rewrite it after every app. If it exists, continue after the last finished row: resume from it and from git, never from memory.

| App | State | Done | Parked (waits for) | PR | Blocked (the question) | Tests | Pages looked at | URL or command to see it |
|---|---|---|---|---|---|---|---|---|

End with: how many are `full`, `current`, `blocked`, `in-flight` and left; the BLOCKED questions in one list; any shared defect.

## 8. After a batch (the owner's side)

1. The owner merges PRs by number. Nothing else is merged.
2. On the owner's word: one PR in the meta repo moves the submodule pins of the merged apps (explicit paths only).
3. On the owner's word: containers are rebuilt, one at a time, with setting **names** compared before and after and the old image tagged.
4. The next batch starts from the new `main`.
