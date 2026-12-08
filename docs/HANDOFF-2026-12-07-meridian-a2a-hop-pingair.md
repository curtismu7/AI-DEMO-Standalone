> **Current standard (owner, 2026-12-08):** every lab opens on the **Console**; **Show details** opens **Agent + Evidence** (`docs/specs/2026-12-08-console-then-details.md`). Where this page says otherwise about layout, the standard wins.

# Handoff: rename the Meridian Pay brand to PingAir in meridian-a2a-hop-LAB, text only (2026-12-07)

Written for: the building agent (Kimi Pro, GLM or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write the question down as `BLOCKED: <question>`, change nothing more in that lab, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-07: "can we just rename it Ping AIr and keep all functionality?", then "change the text to Ping Air", then "push everything to opencode that we can".

**Tier 2.** Colleagues run this lab, and its Real mode reaches a live tenant: tests first, the lab's local gate pasted in the PR, an independent review of the diff, merge only when the owner says "merge N" in the Claude session.

**The contract:** this page. The family's brand rules come from `docs/specs/2026-12-05-pingair-brand.md` and the recipe in `docs/HANDOFF-2026-12-05-pingair-swap.md` section 1 (both on AI-DEMO-Standalone `main`); read them. Where they and this page disagree for this lab, this page wins (it is narrower), and where this page is silent, they apply.

## The prompt the owner pastes

```
Read /Users/cmuir/Development/AI-DEMO-Standalone/docs/HANDOFF-2026-12-07-meridian-a2a-hop-pingair.md on AI-DEMO-Standalone main (git -C /Users/cmuir/Development/AI-DEMO-Standalone fetch origin; git -C /Users/cmuir/Development/AI-DEMO-Standalone show origin/main:docs/HANDOFF-2026-12-07-meridian-a2a-hop-pingair.md) and do what it says: one PR in curtismu7/meridian-a2a-hop-LAB from branch feat/pingair-brand, built in the worktree /Users/cmuir/Development/meridian-a2a-hop-LAB-wt/pingair-brand. Report with section 6.
You cannot ask questions: write BLOCKED with the question and continue with the next step that does not depend on it.
GitHub account curtismu7 only, no AI attribution, explicit staging, never force-push, never edit a vendored copy, your own runs Mock or stubbed unless this page says otherwise, never merge. Real mode is mandatory: wire and stub-test the lab's Real path (section 3). Tests first.
```

## 0. What "done" means

1. One draft PR in `curtismu7/meridian-a2a-hop-LAB` from branch `feat/pingair-brand`, titled `Brand: PingAir Airlines from the shared brand file`, marked ready only when 2 to 7 hold.
2. Every place the page, docs or data show the brand **Meridian Pay** or **Meridian** as a brand now shows PingAir, read from the shared brand file (section 2). The lab works exactly as before in Mock and Real: same steps, same tokens, same doors, same refusals.
3. Everything in section 2 "Keep" is unchanged, and the PR lists each kept `meridian`/`Meridian` with its reason.
4. Full tests pass (server and web, with counts), including the copied `airlineBrand.test.mjs` and the new brand test (step 5), plus build, doctor, `check:ui` and the e2e script, pasted in the PR.
5. Browser proof (section 5) done and the screenshots read by you.
6. Independent review done (section 1a item 4) and its verdict in the PR; fixes re-tested.
7. Your In flight row (rule 18) and the lab's row in `~/Development/UI-STANDARD-STATUS.md` updated. Not merged.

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

## 2. The work

**What this lab is.** meridian-a2a-hop-LAB walks a delegated token chain one hop at a time: a person signs in, an external agent (from the third-party platform **Northbridge Agents**) hands a job to a concierge agent, tokens are exchanged (RFC 8693) and a specialist calls an MCP tool through a Privilege door (`meridian-payouts`, `meridian-payments`). Its fictional brand today is **Meridian Pay, a payouts platform**. The owner wants the brand to be the family airline instead, **text only**: no change to how anything works.

**The new copy (use these words; do not invent more):**
- Brand: `AIRLINE.name` ("PingAir Airlines") for titles and first mention, `AIRLINE.shortName` ("PingAir") elsewhere. Never type the string: import it.
- "Meridian Pay, a payouts platform" becomes "PingAir Airlines' payouts desk". "a payouts platform for creators" (talk track) becomes "PingAir Airlines' payouts desk, which pays travel partners".
- Cast in `web/src/cast.js`: `brand: AIRLINE.name`, ``agent: `${AIRLINE.shortName} concierge` ``, ``specialistPayouts: `${AIRLINE.shortName} payouts agent` ``, ``specialistPayments: `${AIRLINE.shortName} payments agent` ``. `person` stays **Jordan Ellis** (the PingOne user `jordan.ellis` exists in the Real environment) and `platform` stays **Northbridge Agents** (the Real trusted issuer).
- Titles: "Meridian Pay A2A, one hop at a time" becomes ``${AIRLINE.shortName} A2A, one hop at a time`` (renders "PingAir A2A, one hop at a time"); "Sign in to Meridian Pay" becomes ``Sign in to ${AIRLINE.name}``; "Meridian Payouts's Privilege door" (`server/src/flow/steps.js`) becomes ``${AIRLINE.shortName} payouts' Privilege door``; the shelf/content-pack name "Meridian Pay A2A hop lab" becomes "PingAir A2A hop lab", and the `content-pack.json` title "Meridian Pay A2A, one hop at a time: ..." becomes "PingAir A2A, one hop at a time: ..." (rest unchanged).
- `server/src/flow/steps.js` prose: line 10 "Jordan signs in to Meridian Pay ... only the Meridian web app identity accepts it" becomes ``Jordan signs in to ${AIRLINE.name} ... only the ${AIRLINE.shortName} web app identity accepts it``; line 95 "one only Meridian Payouts accepts" becomes ``one only ${AIRLINE.shortName} payouts accepts``. The `aud=meridian-web`, `meridian-*` actor ids and every request field in that file stay (they are ids).
- **Shared brand commit.** The family recipe names `1f764b44`; this page uses `2c9e52d9`, the newest commit that touched `shared/brand/`. `git diff 1f764b44 2c9e52d9 -- shared/brand/` is empty and the pins match (`cbfcffa2...` / `e7a6f4da...`), so they are the same files: no conflict.
- **Rule 17 (consumer agent) does not apply to this PR:** add no views and no UI; text only.

**Keep (protected: never change, and list each kept hit in the PR):**
- Repo, folder, image, container, compose project, shelf id, port 7720-7729 and proxy path: `meridian-a2a-hop-LAB`, `meridian-a2a-hop`, `/meridian-a2a-hop/`.
- Every env key `MERIDIAN_*` (names in code, compose and docs).
- Privilege doors `meridian-payouts`, `meridian-payments`, the identity `MeridianAgent`, the key `meridian-agent`, the grants `meridian-payouts-permit`, `meridian-payments-permit` (AI-DEMO2 `privilege/NAMING-CONVENTION.md`; they are tenant objects: renaming them is not part of this work).
- PingOne client and scope names (`meridian-concierge`, `meridian-payouts`, `meridian-payments`, `mp:*`), the resource audience `meridian-api`, the token claims and audiences in `stub-issuer/` (`meridian-payouts-rs`, `https://mcpgw.meridian.example/...`, `https://issuer.meridian.example`): the Mock door checks compare these, and Real sends the PingOne ones.
- **`stub-issuer/backends.mjs`**, whole file: its `'Meridian **8821'` account labels are the Mock tool output and mirror `payoutsData.js`; they change together in the image follow-up below, not here.
- **`server/src/mcpBackend.js` and `server/src/payoutsData.js`, whole files.** `Dockerfile.mcp` copies only these two files into the SE cluster's `meridian-mcp` image, so an import of the brand file there would crash that image; their data (`'Meridian **8821'` account labels) is what Real returns. Out of scope: write it in the PR as a follow-up for the owner.
- The image name `meridian-mcp`, `.github/workflows`, `Dockerfile`, `docker-compose*.yml` (except comments that name the brand as prose: leave those too).
- Dated records: `docs/specs/2026-*`, `docs/setup-script-handoff.md`, `docs/FINAL-UI-CONVERSION.md`, CHANGELOG entries already written. `docs/live-identity.md`, `CLAUDE.md` and `customer.config.example.json` (Markdown despite the name) have no brand prose today: leave them.

**Steps, in order. Commit after each with the test counts in the message.**

1. **Setup and clash check.** `git -C /Users/cmuir/Development/AI-DEMO-Standalone/standalone/meridian-a2a-hop-LAB fetch origin`, then `git -C /Users/cmuir/Development/AI-DEMO-Standalone/standalone/meridian-a2a-hop-LAB worktree add /Users/cmuir/Development/meridian-a2a-hop-LAB-wt/pingair-brand -b feat/pingair-brand origin/main`. Add your In flight row (rule 18). `gh pr list -R curtismu7/meridian-a2a-hop-LAB`: on 2026-12-07 #45 (run-observability label re-vendor, files under `web/src/run-observability/`) is open and does not clash. If another open PR touches `web/src/cast.js`, `App.jsx`, `SignInForm.jsx`, `steps.js`, README or the talk track, stop: `BLOCKED: clash with #N`.
2. **Copy the shared brand file unchanged, to both places.** From AI-DEMO-Standalone `main` at `2c9e52d9`: `for d in server/src/brand web/src/brand; do mkdir -p $d; for f in airlineBrand.js airlineBrand.test.mjs brand.sha256; do git -C /Users/cmuir/Development/AI-DEMO-Standalone show 2c9e52d9:shared/brand/$f > $d/$f; done; done`. **Web code (`cast.js`, `App.jsx`, `SignInForm.jsx`, any `labTitle.js` / `vite.config.js`) imports only `web/src/brand`; server code (`steps.js`) imports only `server/src/brand`.** Never import the server copy from web: the `Dockerfile` build stage copies only `web` and `docs` (lines 9-11), so the image build would break, and CI does not build the image. **Do not change any test script:** both workspaces run `vitest run`, whose default include already picks up `src/brand/airlineBrand.test.mjs` (a path argument would filter the run down to that one file). Show `airlineBrand.test.mjs` passing in both the server and web output. If the lab's CLAUDE.md forbids lab code under a vendored folder name, add one line naming `brand/` as a copied shared package. Prove the copies: `diff` each against `git show 2c9e52d9:shared/brand/<f>` prints nothing.
3. **Write the brand test first (red).** `server/test/brand.test.js` (or the web workspace if that is where the strings render): (a) the cast `brand` equals `AIRLINE.name` and the agent names start with `AIRLINE.shortName`; (b) a scan of the shipped text files (web/src, server/src, README, content-pack, talk track, docs/shelf-entry.json, web/index.html) finds no whole-word, case-sensitive `Meridian` (regex `(?<![A-Za-z0-9_-])Meridian(?![A-Za-z0-9_-])`, which skips `MeridianAgent`, `meridian-*` and `MERIDIAN_*`) outside the Keep list (skip `server/src/brand`, `web/src/brand`, `server/src/mcpBackend.js`, `server/src/payoutsData.js`, `stub-issuer/`, `Dockerfile`, `Dockerfile.mcp`, dated docs, by exact path); (c) `findRetiredNames()` over the same text returns `[]`. Run it: it must fail on `origin/main` content. Commit the red test only if the lab's hooks allow; otherwise note the failing output in the PR.
4. **Swap the text.** `web/src/cast.js`, `web/src/App.jsx` (h1 at line 187; line 196 `fillCast('Jordan Ellis')` stays), `web/src/SignInForm.jsx`, `server/src/flow/steps.js` (prose only), `web/src/diagrams/mh-delegation-chain.json` title (JSON: use the lab's `{{cast.brand}}` token, which `fillCast` already fills in `DiagramView.jsx`), `web/index.html` title (the `%LAB_TITLE%` Vite-plugin pattern from the swap recipe 4, or a plain literal plus a test that it equals the built title if the plugin does not fit; say which), README, CLAUDE.md brand prose, `customer.config.example.json`, `docs/talk-track.md`, `docs/shelf-entry.json`, `content-pack.json` (regenerate if a script builds it: `npm run` lists scripts; hand-edit only if nothing generates it, and say so), `package.json` descriptions. Use a Python script with an explicit old-to-new map, never `sed -i`. Any other hit the grep finds: swap it if it is brand prose, keep and list it if it is on the Keep list, `BLOCKED` if you cannot tell.
5. **Green.** Full tests (Air first): `air-test /Users/cmuir/Development/meridian-a2a-hop-LAB-wt/pingair-brand -- npm test`, then `npm run build`, `npm run doctor`, `npm run check:ui`. **e2e must never hit port 7720** (the owner's running Real copy; `scripts/e2e.mjs` defaults to it and would pass on the old build): build, then start your branch server isolated on 7721 with `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env PORT=7721 node server/src/index.js &` (not `npm start`, whose prestart registers a shelf entry), write down its PID, check `curl -s http://127.0.0.1:7721/api/info` says mock, run `BASE_URL=http://127.0.0.1:7721 npm run e2e`, then stop that PID. The final grep (paste it): `git grep -n -I -w Meridian -- . ':!server/src/brand/**' ':!web/src/brand/**' ':!server/src/mcpBackend.js' ':!server/src/payoutsData.js' ':!stub-issuer/**' ':!Dockerfile' ':!Dockerfile.mcp' ':!docs/specs/**' ':!docs/setup-script-handoff.md' ':!**/FINAL-UI-CONVERSION.md' ':!CHANGELOG.md'` prints nothing, or only hits you justify one by one (`-w` also catches `Meridian's`, `Meridian,` and `Meridian:`; `MeridianAgent` and `meridian-*` do not match because they are other words or lowercase).

## 3. Privilege doors and Real mode

Doors this lab uses in Real: `meridian-payouts` (`query_account_payouts`) and `meridian-payments` (`take_guest_payment`), granted by `meridian-payouts-permit` and `meridian-payments-permit` to the demo users and the identity `MeridianAgent`. **You may not create, rename or change any of them, or call them.** This work changes text only; Real behaviour, payloads and identifiers must not change.

For this lab "wire Real" means: the Real path renders the new brand too (the Real sign-in form header, the hop titles, the banner in Real), and nothing it sends changes. Prove it with the existing Real-mode tests (stubbed upstreams) passing unchanged, plus a new stub test using the existing seam `createRealFlow({ netguard: { fetchImpl } })` (see `server/test/gateway-trace.test.js:141-142`): (a) in Real mode, the step blurbs (`GET /api/flow/steps` or `stepById`) contain `AIRLINE.shortName`, and a web test renders `SignInForm` and finds `AIRLINE.name` (the server never renders the form); (b) the requests sent to the stubbed `/as/token` and door have the same form field names and the same non-JWT values as on `origin/main` for the same inputs (record the expected values in the test; JWT values and time claims are normalised, because the external signer puts `Date.now()` in `iat`/`exp` and ES256 signatures are randomised). The test must fail if the Real branch is removed.

Known and out of scope (do not fix, list in the PR for the owner): Mock and Real tool output both still say "Meridian **8821" (Mock from `stub-issuer/backends.mjs`, Real from the `meridian-mcp` image built from `payoutsData.js`): a follow-up for the owner, together with an image rebuild; and at the gateway only the payouts client maps to `MeridianAgent`, so a payments-client token gets 401 at the payments door (owner decision pending, 2026-12-07).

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
air-test /Users/cmuir/Development/meridian-a2a-hop-LAB-wt/pingair-brand -- npm test      # server + web counts; airlineBrand.test.mjs and brand.test.js listed
air-test /Users/cmuir/Development/meridian-a2a-hop-LAB-wt/pingair-brand -- npm run build
T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env npm run doctor
npm run check:ui
BASE_URL=http://127.0.0.1:7721 npm run e2e      # against YOUR isolated server on 7721 (section 2 step 5), never 7720
bash scripts/check-no-ai-attribution.sh
<the section 2 step 5 grep>
for f in airlineBrand.js airlineBrand.test.mjs brand.sha256; do diff server/src/brand/$f <(git -C /Users/cmuir/Development/AI-DEMO-Standalone show 2c9e52d9:shared/brand/$f); done
```

## 5. Browser proof (a 200 is not proof)

The lab container runs the old code until the owner rebuilds it after merge, so run your branch locally in Mock, isolated (rule 7), on 7721 with `node server/src/index.js` as in section 2 step 5 (7720 is the owner's running Real copy: never stop, restart or test against it). Check `GET /api/info` says mock. Walk all seven steps and the refusal chips. Screenshots in `$TMPDIR` at 1600px and 375px, light and dark: the header, the sign-in form, a hop card and the delegation-chain diagram show PingAir Airlines / PingAir; the name wraps and is not clipped at 375px; nothing says Meridian Pay. Read each screenshot yourself and describe it in the PR.

## 6. Stop here and report

Do not merge, rebuild containers, change shelf entries, proxy routes, images or submodules, or open a pin PR. Report: the PR link, test counts, the section 4 output, screenshot paths, the kept-`meridian` list, every `BLOCKED` and `PARKED` item, any credential queued (none expected), the doors for the owner's `gw-policy-check.sh meridian-payouts meridian-payments`, and the line `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`.

## 7. Traps already hit in this family

Keep these in every handoff:
- **The builder merged its own PRs.** In the PingAir swap (2026-12-06), 15 lab PRs were merged about 7 seconds apart within 98 seconds and a pin PR was opened and merged, all before any review or owner go; batch 2 repeated the burst. Rule 10 applies to scripts too. Your job ends at "PR open, ready, green, reported".
- **A merge typed into the Kimi session went through unreviewed.** On 2026-12-07 the owner typed "merge 1084 and 1101" and, in another session, "do it" after a suggested next step; opencode Kimi sessions merged AI-DEMO-Standalone #1084 and three lab PRs outside the merge gate, before the Claude review was finished. In one case Kimi itself proposed "merge the three reviewed PRs" when the owner asked "what next?", though the Claude review had sent two of them back. Section 1a item 5: never propose a merge, and send the owner to the Claude session instead.
- **Drafts block the merge.** The PingAir batch 2 PRs were left as drafts, so the owner's "merge N" was refused by the merge gate until each was marked ready. Mark a PR ready when it is finished.
- **A brand import crashed a cluster image (risk named here, not yet hit).** `Dockerfile.mcp` copies only `mcpBackend.js` and `payoutsData.js`; anything they import must be in that COPY line. That is why both files are on the Keep list.
- **Lowercase ids are not brand text.** The PingAir swap kept every id a Real path sends, a tenant holds or an image registers (swap handoff recipe 4); here that is everything `meridian-*`/`MERIDIAN_*`.
