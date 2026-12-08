> **Current standard (owner, 2026-12-08):** every lab opens on the **Console**; **Show details** opens **Agent + Evidence** (`docs/specs/2026-12-08-console-then-details.md`). Where this page says otherwise about layout, the standard wins.

# Handoff: add a two-token OBO scenario (`X-Actor-Token`) to pf-privilege-obo-LAB (2026-12-07)

Written for: the building agent (Kimi Pro in opencode). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that lab, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-07: "ok build demo for it", then chose "Add to existing lab" and "Start a Kimi session".

**Tier 2.** Tests first, the lab's local gate pasted in the PR, an independent review of the diff, merge only when the owner says "merge N".

**The contract:** this page. Facts about the gateway behaviour: AI-DEMO2 `main`, `privilege/PF-OBO-WITH-PINGFEDERATE-SETUP.md` section "Two-token OBO", and the Postman collection `privilege/postman/privilege-obo-two-token.postman_collection.json` (it is the exact Real call sequence, 9/9 live on 2026-12-07).

## 0. What "done" means

1. One PR in `curtismu7/pf-privilege-obo-LAB` from branch `feat/two-token-obo`, ready, green, not merged.
2. A third scenario beside the existing two shapes, "Two tokens (actor)", in Mock and in Real, showing three outcomes: one token (`act` = gateway -> agent), two tokens (`act` = the actor, agent nested), garbage actor refused.
3. The two existing shapes behave and read as before (the recorded video shows them).
4. Full tests, `npm run doctor`, image build and start, browser proof.

## 2. The work

Worktree: `~/Development/pf-privilege-obo-LAB-wt/two-token-obo`, from `origin/main` of `~/Development/AI-DEMO-Standalone/standalone/pf-privilege-obo-LAB`.
This lab is NOT on the final UI standard. Do not convert it, do not re-vendor any shared kit, do not change `video/take.py` or the existing captions. No consumer view (section 1 rule 17 is N/A: the lab has no agent chat). Minimum change.

1. Tests first (`test/obo-real.test.js` stub, `test/server.test.js`, the web tests).
2. Real (`server/src/oboReal.js`): add shape `actor`, using the existing gateway door and settings (no new `.env` variable). After the existing exchange, get the actor token: `client_credentials` as the agent client with `resource=<gateway door>` and `scope=mcp`. Call the door with `Authorization: Bearer <agent token>`, `X-Actor-Token: Bearer <actor token>`, `X-Actor-Token-Type: urn:ietf:params:oauth:token-type:access_token`: `tools/list`, then `whoami`. The refusal control for this shape is a garbage `X-Actor-Token` with a valid `Authorization`: expect HTTP 502 (the gateway's answer when PingFederate refuses the exchange). For this shape only, that 502 is the expected refusal; elsewhere 502 stays an error. Fix the "actor_token: not sent" and SPEC.exchange wording only where it would now be wrong for this shape (the agent's own exchange still sends no actor_token; the gateway's does).
3. Mock: the same three outcomes in the simulated chain, labelled as simulated, with the Rule 25 trace and rule 27 run log rows following the existing honesty rules. Mock claims must match the Real ones above.
4. UI (`RealObo.jsx`, `FlowSim.jsx`/scenarios): show the two headers and which token is subject and which is actor.
5. Say on the page and in the README, plainly: the actor is a PingFederate client-credentials token from the same client as the agent; SPIRE actors and a raw user token as subject are not covered; the gateway does not validate the actor token (PingFederate does), and there is no may-act rule.
6. Add the scenario to `docs/talk-track.md` and update the lab's `CLAUDE.md` line "Two shapes".

## 1. Rules that never bend

Repeat these to any subagent you start.

1. **One worktree per lab, never the shared checkout.** `git -C <lab checkout> fetch origin`, then `git -C <lab checkout> worktree add <path> -b <branch> origin/main`. In the lab checkout you only run `fetch` and `worktree add`. Never edit `~/Development/AI-DEMO-Standalone` or its `standalone/<lab>` folders.
2. **GitHub account `curtismu7` only.** Run `gh auth status | grep Active` before any push. If it is not `curtismu7`, run `gh auth switch --user curtismu7`. Take the repo name from `git remote get-url origin`, not from the folder.
3. **Commit identity:** `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit -m "..."`.
4. **Stage files by name.** Never `git add -A` or `git add .`.
5. **Never** force-push, `git stash`, `pkill -f`, or kill a process by port. Stop only a process you started, by the PID you wrote down. `git fetch` and re-read the PR head right before every push.
6. **No AI attribution anywhere:** no `Co-Authored-By` trailer and no "Generated with ..." line, in commits, PR bodies, comments or files.
7. **Your own runs are Mock or stubbed, isolated** (unless section 3 says otherwise). **Real mode is still mandatory to wire and test** (section 3, owner 2026-12-07). Every test run, server and browser run: `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env <command>`. Read `GET /api/info` first from a server you started; it must say `source: mock`. Never run a lab live in Real and never call a tenant (Real-mode tests with every upstream stubbed are required: section 3).
8. **Heavy work goes to the MacBook Air:** `air-test <worktree> -- <command>`. It syncs only tracked files, so `git add` new files first. On exit 3, run locally one heavy command at a time and say so in the PR.
9. **Never rebuild, restart or stop a container you did not start.** Docker is OrbStack only. Rebuilding a lab after merge is the owner's step, through the Demo Shelf.
10. **Never merge, in any way:** not with `gh pr merge`, the API, auto-merge or a script, and never open or merge a pin (submodule-bump) PR in AI-DEMO-Standalone. Only the owner says "merge N"; the reviewer pins. Open PRs as drafts while you work and run `gh pr ready <N>` when one is finished (green CI, review clean): the owner's merge gate refuses drafts, and "ready" still does not mean merge. Never touch a worktree, branch or uncommitted file you did not create.
11. **Screenshots, logs, diffs and drafts go in `$TMPDIR`**, never in the repo.
12. **Status file:** update the lab's row in `~/Development/UI-STANDARD-STATUS.md` whenever its status changes. It is a loose file: edit it directly and never delete another agent's row or note.
13. **Credentials:** if you create or find one, never print it. Queue it with `BW_QUEUE_AGENT="<your name>" ~/.local/bin/bw-queue add --item "<System> - <purpose> (<user>)" --username <U> --uri <URL> --note "<where it lives>" --source env-file|k8s-secret|k8s-configmap --check`, and name the item in your report.
14. **Privilege names (rulebook rule 28):** before a change touches a Privilege door, agent key or policy name (code, `.env.example`, stories, tests, docs), read `AI-DEMO2/privilege/NAMING-CONVENTION.md` on AI-DEMO2 `main`. Never rename or create a Privilege object unless section 3 says so; otherwise it is `BLOCKED: owner`.
15. **Never edit a vendored copy.** Copy from `shared/` at a merged commit and re-pin. A needed change goes into `shared/` through its own PR.
16. **Read before you build:** `~/Development/STANDALONE-RULES.md`, the lab's `CLAUDE.md`, this page, and the documents it names. Use the skills that apply (`standalone-demo`, `webapp-testing`, `verification-before-completion`).
17. **Consumer agent by default (rulebook rule 32, owner 2026-12-07).** Any lab with an agent opens on the consumer view: the lab's site with the agent in a corner panel, or the full-page chat. Show details opens today's Agent + Evidence page on the same run. Draw it with the kit's `ConsumerViews`, vendored byte for byte from AI-DEMO-Standalone `main` as it is today, with `site.js` as data only. Never hand-build the views or add a second agent UI. Rules: `docs/specs/2026-12-07-consumer-first-standard.md`. Steps: `docs/HANDOFF-2026-12-07-consumer-agent-ui.md` Phase B. Example: poppy-demo-LAB #87. `check-agent-standard` row `29.default` reports a lab that skips it.
18. **Keep your In flight row current.** `~/Development/AGENT-UI-SWEEP-TRACKER.md` section 0 has one row per live PR or job across sessions (loose file; edit under the lock its section 1 describes). Add your row when you start, with your session id, and update it when the PR opens, a review lands or you are blocked. In "Owner go" write only words the owner typed in your own session, never a go relayed by another session or a summary. Never edit another session's row, and never send a job into a session another row names.

### 1a. If you run in opencode (Kimi)

opencode does not load `~/.claude/CLAUDE.md` or Claude Code skills, and Claude sessions cannot see you. So:

1. **Skills:** read the skill files directly and follow them, e.g. `~/.claude/skills/standalone-demo/SKILL.md`, `~/.claude/skills/webapp-testing/SKILL.md`, `~/.claude/skills/verification-before-completion/SKILL.md`.
2. **Rules:** section 1 is the whole rule set for you. Repeat it to any subagent you start.
3. **Worktrees** go at the path this page names, never under `$TMPDIR/opencode/`.
4. **Independent review:** start the opencode `reviewer` subagent (`~/.config/opencode/agents/reviewer.md`, read-only) with the full path of the saved diff and this page, never your summary. Put its verdict in the PR. A Claude session also reviews every Kimi PR.
5. **Kimi never merges, even when asked in this session.** The merge gate that checks the reviewed head and green checks runs only in Claude Code, so a merge from opencode skips it. If the owner types "merge N" (or "do it" after you name a merge) in your session, do not run it: reply "Merges go through Claude: ask the Claude session to merge #N." This covers `gh pr merge`, the API, auto-merge and pin PRs. Never propose a merge as a next step, and never call a PR "reviewed" unless the Claude review on the PR says it is clean; list the open review findings instead.

## 3. Privilege doors and Real mode

Door: `lab-obo-pf` (key `lab-obo-pf-key`). It exists and is configured, and PingFederate `cmuir-pf` already accepts the actor token. Change no Privilege or PingFederate object. Your runs are Mock or stubbed. Real settings are the lab's existing `PFO_USER_*` / `PFO_OBO_*` names.

**Real mode is mandatory (owner rule, 2026-12-07: "new rule that Real mode is mandatory in the sweep").** Any handoff that builds or changes a lab's UI or flow wires and tests that lab's Real path too. Mock-only work is not done.
- **Wire:** the same UI in both modes, with Real hops and redacted tokens in every view the change touches, and the mode notice and badge reading REAL.
- **Real-only safeguards hold:** nothing re-runs a Real turn by itself; a held call is denied first by Start over; netguard allows only the lab's Real hosts, and only during a Real run.
- **Test with stubs:** drive the lab server in Real mode with every upstream stubbed. Each test must fail if the Real branch is removed.
- **Missing pieces:** if Real is broken, fix it. If it needs a tenant object, door, key or credential that does not exist, write `BLOCKED: owner, Real needs <object>` with its convention name, and never create it.
- **Real check section in the PR:** list the doors, the `.env` variable names (never values), the prompts and the expected outcomes. The owner runs it live, and the lab is done only when that check passes or the owner waives it.
- **Report line:** `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`.

**Check what the gateway enforces before any door test.** `~/Development/AI-DEMO2/scripts/gw-policy-check.sh <door> [...]` (read-only) prints the policy each SE gateway node (new1, pool1, pool2) holds for the door, and it exits 1 when the nodes differ. Expected: `-full` = `.*`, `-limited` = the 7 read-only tools, `-blocked` = no policy. If the output is wrong, the problem is the policy or the sync, not the lab, so write `BLOCKED: owner` with the output. If it is right and a call is still refused, look at the token, claims or app mapping. The script reads the cluster with the owner's kube context; it never prints the policy dump, which holds `TenantRootKey`. Never save that dump yourself.

- **Your runs are Mock or stubbed (the default):** do not run it. In your report, list every door the lab uses so the owner can run it before the first Real take.
- **Handoff that allows Real or door work:** run it for every door the lab uses before the first Real call, and again after any policy change (wait ~4 minutes for the sync first). Run it without rule 7's `HOME` override, which hides the kube config. Paste the output in the PR.

## 4. Checks before you say done (paste the output)

```
air-test <worktree> -- sh -c 'npm ci && npm run build && npm test && npm run doctor'
gitleaks detect --source <worktree>
```

**Build the image and start it** (any change to a lab that ships a Docker image). Tests do not boot it, and most labs' CI does not either: on 2026-12-07 poppy-demo-LAB #87 passed 1,534 tests while its image would not start, because new files were not copied into it. With OrbStack, build from your worktree and run it with `docker run`, never compose and with no env file (a compose `env_file` can fall back to `~/Development/.env`, which is Real), under a name of your own on a free loopback port (`127.0.0.1:<port>`), in Mock with an isolated env. Paste `GET /api/health` and `GET /api/info` (it must say mock), load the page, then stop and remove only the container you started. Never touch another container.

## 5. Browser proof (a 200 is not proof)

Your own container from section 4 on a loopback port, in Mock: run all three outcomes and the two existing shapes, light and dark, at 1600px and 375px. Screenshots go in `$TMPDIR`, and you read them.

## 6. Stop here and report

Do not merge, create repos, shelf entries, proxy routes, submodules or releases unless this page says so. Report: the PR link(s), test counts, the checks' output, screenshot paths, every `BLOCKED` and `PARKED` item, any credential queued, (section 3) the doors the owner should check with `gw-policy-check.sh`, and the `Real:` line.

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. Section 1a item 5: never propose a merge, and send the owner to the Claude session instead.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.

- The repo is public: no tenant ids or secrets in code, tests or docs.
