# Handoff: swap AirGuard Airlines for PingAir Airlines in 57 labs (2026-12-05)

Written for: the building agent (Kimi Pro) that works alone, one lab at a time, and cannot ask the author questions. The coordinating session wrote this page and does not build these labs. **Owner:** curtismu7.

**What this is.** The family's fictional airline is now **PingAir Airlines** (short name **PingAir**). The name lives in one shared file, `shared/brand/airlineBrand.js`; each lab copies that file and reads the name from it, so the next rename is a shared edit plus a re-copy. Three pilot labs are done and merged (privilege-rate-limit-LAB #13, gateway-suite-LAB #33, aeroguard-agent-governance-LAB #93) and pinned (AI-DEMO-Standalone #947). This page covers **step 2 of the rollout: the 57 labs that still say AirGuard Airlines on `main`** (sweep of 2026-12-05). The contract is the spec, `docs/specs/2026-12-05-pingair-brand.md` (criteria 1 to 8, unhappy paths, out of scope): read it first. The older airline spec `docs/specs/2026-11-28-airline-default-fleet.md` still holds for everything except the name (canonical cast, vertical id `airlines`, its recipe notes and traps).

**Tier 2.** One PR per lab; an independent review of each diff; merge only on the owner's "merge N".

## 0. Rules (repeat them to any subagent you start)

1. **Worktrees only.** Each lab: a new worktree on its own branch `feat/pingair-brand`, from that lab's `origin/main`, with a unique folder (for example `~/Development/pingair-swap-wt/<lab>`). Never edit the shared checkout `~/Development/AI-DEMO-Standalone` or its `standalone/<lab>` folders. Output you don't commit (screenshots, logs) goes in `$TMPDIR`.
2. **GitHub account `curtismu7` only** (`gh auth status`; `gh auth switch --user curtismu7` first if needed). **No AI attribution anywhere**: no "Generated with ..." line and no `Co-Authored-By` trailer in a commit, PR body, comment or file. Commit with `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit` (a fresh clone picks up a corporate email otherwise). Stage files by name, never `git add -A`. Never force-push, never `git stash`, never `pkill -f`, never kill a process by port.
3. **One lab, one branch, one PR.** Open the PR and stop. **Never merge**; the owner says "merge N".
4. **Test isolation.** Run tests, dev servers and browser runs with `T=$(mktemp -d); HOME=$T STANDALONE_ENV=$T/none.env ...` so no real `.env` is read; check `source: mock` in `GET /api/info` before trusting a run. Never use real tenant credentials.
5. **Heavy work** (`npm ci`, tests, builds) goes to the Air: `air-test <worktree> -- <cmd>` (`git add` new files first; it syncs tracked files only). On exit 3 (unreachable or overloaded) run locally and say so in the PR. Docker is OrbStack.
6. **Shell.** The shell is zsh: an unquoted `$VAR` holding several words is not split. Do renames with a Python or perl script holding an explicit name map, never `sed -i` (and `\b` is unreliable on macOS).
7. **Never rebuild or restart a running container.** Rebuilding labs is the owner's step after merge.
8. **Credentials.** None are needed. If you create or find one, say so in your report and tell the owner to save it in Bitwarden (item name, user, where the value lives); never print the value.
9. **Status file.** After each PR, update that lab's row in `~/Development/UI-STANDARD-STATUS.md` (a loose file: edit it directly, keep other agents' notes): "PingAir brand PR #N open", later "merged".
10. **Read before you act:** `~/Development/STANDALONE-RULES.md`, the lab's `CLAUDE.md`, the spec above, and invoke the skills `standalone-demo`, `webapp-testing` and `verification-before-completion`.

## 1. The recipe (settled by the three pilots)

Copy from AI-DEMO-Standalone `main` at **`1f764b44`** (PR #919). Name that commit in each PR description. The pin file there says `airlineBrand.js` = `cbfcffa2...`, `airlineBrand.test.mjs` = `e7a6f4da...`.

1. **Check for a clash first.** `gh pr list -R curtismu7/<repo>`. If an open PR converts the shell, adopts the chat driver, or touches the files you will change (the lab's cast, story or vertical data), **skip the lab this round**, list it in your report, and come back after that PR merges. Section 3 names the ones open on 2026-12-05.
2. **Copy the three files unchanged.** `shared/brand/airlineBrand.js`, `airlineBrand.test.mjs` and `brand.sha256` go byte for byte into `server/src/brand/` (and into `web/src/brand/` only if web code needs the name; most web tests can import the server copy, as privilege-rate-limit does: `import { AIRLINE } from '../../../server/src/brand/airlineBrand.js'`). In a lab whose vendored-files rule forbids lab code under a vendored name, add one line to its `CLAUDE.md` naming `brand/` as a copied shared package.
3. **Make the copied test run.** A server whose test script is `node --test test/*.test.js` becomes `node --test test/*.test.js src/brand/*.test.mjs`. Vitest's default include already collects it. Labs whose `repo.test` pins the exact test script (privilege-rate-limit had one) need that pin updated in the same commit. Show `airlineBrand.test.mjs` passing in the PR.
4. **Replace every literal.** In `server/src` and `web/src` (and the lab's own data folders: `stories/`, `content/`, `server/data/`, `data/`): the brand becomes `AIRLINE.name` (full name, titles and first mention) or `AIRLINE.shortName` (everyday use); the host `airguard` becomes `AIRLINE.host`; emails use `airlineEmail('emma.hartley')`; flight ids use `flightNumber(n)` (`AGA101` becomes `PGA101`); every "SkyMiles" becomes `AIRLINE.loyaltyProgram` ("PingAir Miles"; "SkyMiles account" becomes `` `${AIRLINE.loyaltyProgram} account` ``). SkyMiles is a real airline's programme, so it goes everywhere it is shown, including attack text, fixtures and canned replies. Any of the older names in `RETIRED_AIRLINE_NAMES` (Northwind Air, Meridian Air, Larkspur Air and the rest) that a swapped lab still shows goes the same way.
   - **JS packs** (`cast.js` and similar): import `AIRLINE` and set `brand: AIRLINE.name, short: AIRLINE.shortName`. If the lab builds labels like `"AirGuard LLM key"`, use the short name there (privilege-rate-limit's `pack()` takes a `label` that defaults to the short name for the airline pack).
   - **JSON data** (`verticals/airlines.json`, `stories/airlines.json` and the like) cannot import. In order of preference: (a) remove the brand fields from the JSON and have the loader fill them from `AIRLINE` (`{ ...json, brand: AIRLINE.name }`); (b) use the lab's existing token (`{{castBrand}}`) in prose and make sure the loader fills it from `AIRLINE`; (c) only if neither is possible, keep the new literal and add a test that asserts it equals `AIRLINE.name`, and list it in the PR as an exception to criterion 2.
   - **Tests** name the brand only through `AIRLINE` (no `'PingAir Airlines'` string in a test), and build regexes from it with dots escaped (`AIRLINE.emailDomain.replace(/\./g, '\\.')`).
5. **Retired-names test.** If the lab has an airline-default or retired-names test (`airlineDefault.test.js`, `airlines.test.js`, `airguard.test.js`, `retired-names.test.js`), point it at `findRetiredNames()` over the rendered airline run (catalog, answers, traces, story text, generated files) and expect `[]`. If it has none, add one. A scan of shipped files must skip the vendored brand folder by exact path (`path.join(ROOT, 'server/src/brand')`), not by a bare folder name: the brand file itself lists the retired names. Rename a test file named after the old brand (`airguard.test.js` becomes `airline-brand.test.js`) only if nothing else references the name.
6. **Generated files are regenerated, never hand-edited:** `content-pack.json`, `mockTable.json`, `docs/talk-track.md`, `consoleTable.json`, goldens. Use the lab's own build script (`npm run` lists them; `scripts/build-content-pack.mjs` and the like) and run its drift tests. **Goldens** (hostile-a2a, hostile-mcp, privilege-demo's Cedar goldens and any other): re-record only with the lab's own script, and only if every changed line is a brand swap; paste the count in the PR ("N of N changed lines are brand-only"). If any changed line is not a brand swap, stop and report that lab; do not re-record.
7. **Docs.** README, CLAUDE.md, `customer.config.example.json` and the talk track name PingAir Airlines. **Do not edit history:** dated specs (`docs/specs/2026-*`), `docs/FINAL-UI-CONVERSION.md`, `CHANGELOG.md` entries already written and other dated records keep the name they had (add a new CHANGELOG entry if the lab keeps one). Do not touch `video/` or `releases/` (released videos are not re-recorded).
8. **Check.** `git grep -n -I -E "AirGuard|airguard\.example|SkyMiles|AGA[0-9]" -- server/src web/src ':!**/brand/**'` prints nothing (plus the lab's data folders). Run the lab's full tests (Air first). Start the lab in Mock (rule 4) and open the default page at 1600px and 375px, dark and light: it shows PingAir Airlines; read the screenshot. A browser check through the lab proxy `https://local.ping-devops.com:8443/<lab>/` is only possible if that lab's container already runs the new code, which it won't until the owner rebuilds it: a local Mock run of your worktree is enough, say which you did.
9. **Independent review.** A fresh subagent gets the diff (`git diff origin/main...`), the spec path and this page, not your summary. Fix what it finds, re-run the tests.
10. **PR.** Title `Brand: PingAir Airlines from the shared brand file`. Body: the shared commit `1f764b44`; criteria 1 to 8 of the spec, each with its evidence (test output lines, grep output, screenshot description); where the tests ran (Air or local); any JSON exception (4c) or skipped golden. Then update the status file (rule 9).

## 2. Protected (any lab)

Repo, folder, image, container and lab-proxy path names (`airguard-LAB`, `/airguard/`, `aeroguard-...`), shelf ids and ports; Privilege doors, keys and policies (`AI-DEMO2/privilege/NAMING-CONVENTION.md`); PingOne and PingFederate tenant objects; protocol names and scopes; Real-mode identifiers and behaviour; released videos; SE cluster images; anything under `video/` or `releases/`. Vertical id `airlines` stays (an existing `airline` alias stays too). Finance, health and retail packs keep their own brands.

## 3. The labs, in batches

Do the batches in order; within a batch any order. After the owner merges a batch, open **one** pin PR in AI-DEMO-Standalone for it (new worktree, `git update-index --cacheinfo 160000,<full sha of the lab's origin/main>,standalone/<lab>` per lab, no `VERSION` bump unless the owner asks), like #947. "Wait" means an open PR on 2026-12-05 that the swap would clash with (recipe step 1): re-check it when you reach the lab.

### Batch 1: JS cast pack (the privilege-rate-limit pattern), 19 labs

| Lab | Where the brand lives (beyond README, CLAUDE.md, `customer.config.example.json`, content pack, talk track) | Note |
|---|---|---|
| a2a-lab-LAB | `server/src/cast.js` | |
| agent-identity-academy-LAB | `server/src/cast.js`, `server/diagrams/aia-digital-assistant.json` | If the diagram JSON is pinned by a `diagrams.sha256` shared with diagram-studio, leave it and list it in the PR. |
| ai-policies-LAB | `server/src/cast.js`, `server/src/mockTable.json` (generated) | |
| ciba-approval-sequence-LAB | `server/src/cast.js`, `web/src/App.jsx` | `scripts/repo.test.mjs` names the brand. |
| coding-agents-LAB | `server/src/cast.js`, `mockTable.json` | |
| data-protection-LAB | `server/src/cast.js`, `mockTable.json` | |
| federated-identity-LAB | `server/src/cast.js`, `mockTable.json` | Open #7 (stylesheet re-pin) does not clash. |
| intent-purpose-behaviour-LAB | `server/src/cast.js`, `mockTable.json` | |
| mcp-gateway-lab-LAB | `server/src/cast.js` | |
| mcp-surface-LAB | `server/src/cast.js`, `mockTable.json` | Open #34 (Help dialog): check its files first. |
| observability-LAB | `server/src/cast.js` | Not observability-run-LAB (that one is step 3). |
| p1-third-party-exchange-LAB | `server/src/cast.js` | |
| pingcli-LAB | `server/src/cast.js` | |
| pingone-events-LAB | `server/src/cast.js` | |
| privilege-google-secrets-LAB | `server/src/cast.js` | |
| privilege-owasp-lab-LAB | `server/src/cast.js` | |
| saas-access-LAB | `server/src/cast.js`, `mockTable.json` | |
| salesforce-privilege-LAB | `server/src/cast.js` | Open #8 (run observability): check its files first. |
| secrets-vault-LAB | `server/src/cast.js`, `mockTable.json`, `web/src/helpContent.js` | |

### Batch 2: JSON vertical or story data (recipe 4, JSON), 19 labs

| Lab | Where the brand lives | Note |
|---|---|---|
| aggregate-entitlement-LAB | `web/src/data/verticals/airlines.json` | Web-only pack: the brand copy goes in `web/src/brand/`. |
| mcp-tools-LAB | `web/src/data/verticals/airlines.json` | Same. |
| personal-agents-LAB | `server/src/data/verticals/airlines.json` | |
| privilege-bedrock-assume-role-LAB | `server/src/data/verticals/airlines.json` | |
| privilege-model-armor-LAB | `server/src/data/verticals/airlines.json` | |
| privilege-model-fallback-LAB | `server/src/data/verticals/airlines.json` | Open #15: check its files first. |
| privilege-semantic-cache-LAB | `server/src/data/verticals/airlines.json` | |
| q4-targets-LAB | `server/src/data/verticals/airlines.json` | |
| progressive-trust-ladder-LAB | `server/data/stories/airlines.json`, `server/data/talk-track.json` | |
| cimd-LAB | `stories/airline.json`, `stories/airlines.json` | Keep the `airline` alias. |
| pingfederate-LAB | `stories/airlines.json`, `web/src/testApi.js` | |
| pingone-LAB | `stories/airlines.json`, `server/src/customer.js` | |
| mcp-auth-conformance-LAB | `server/data/verticals.json`, `server/data/talk-track.json` | |
| jit-lab-LAB | `server/data/stories.json`, `server/src/cast.js` | **Wait:** #36 (chat-driver sweep). |
| obo-lab-LAB | `server/data/stories.json`, `server/src/cast.js` | Open #32: check its files first. |
| jev-lab-LAB | `server/data/scenarios.json`, `server/src/corpora.js`, `server/src/decisions.js` | |
| hostile-a2a-LAB | `web/src/data/verticals/airlines.json`, `server/src/customer.js` | Golden (recipe 6). |
| hostile-mcp-LAB | `web/src/data/verticals/airlines.json`, `server/src/gateway-fixtures.js`, `server/src/session.js`, `web/src/helpContent.js` | Golden; has a `retired-names.test.js` already. |
| privilege-demo-LAB | `web/src/data/verticals/airlines.json`, `server/src/customer.js`, `web/src/customer.js` | Tests run under Vitest in both workspaces; Cedar goldens (recipe 6). |

### Batch 3: brand in story or flow code, 16 labs

| Lab | Where the brand lives | Note |
|---|---|---|
| agent-mcp-door-demo-LAB | `server/src/flow.js` | Its tests keep their own list of old names (Skyline Air): replace that list with `findRetiredNames()` (recipe 5). |
| personal-agent-demo-LAB | `server/src/flow.js` | |
| agent-session-guard-LAB | `server/src/tools.js`, `web/src/AgentRunTab.jsx`, `content/customer-story.fixture.json` | Tests run from the root (`npm test`). |
| no-tool-no-promise-LAB | `content/stories.json`, `server/src/customer.js`, `server/src/scenarios.js`, `web/src/App.jsx`, `web/src/components/Story.jsx` | |
| attack-gallery-LAB | `server/src/catalog.js`, `parties.js`, `runner.js`, `world.js`, `web/src/data/verticals/airlines.json`, `scripts/e2e.mjs` | SkyMiles appears in attack text and `docs/attack-catalog.md` (not history: swap it). |
| ai-demo-standalone-LAB | `server/src/cast.js`, `explain.js`, `hops.js`, `pdpData.js`, `policyData.js` | |
| intent-console-lab-LAB | `server/src/cast.js`, `doctor.js`, `intents.js`, `story.js`, `server/diagrams/intent-resolution.json` | **Wait:** #14 (final UI conversion). |
| customer-agent-LAB | `server/src/cast.js`, `server/src/verticalText.js`, `data/replies.json`, `scripts/e2e.mjs` | Open #56 (live evidence): check its files first. Keep the Real switch to Banking. |
| delegation-lab-LAB | `server/src/cast.js`, `web/src/helpContent.js` | **Wait:** #39 (final UI conversion). |
| gateway-claims-LAB | `server/src/cast.js`, `server/src/consoleTable.json`, `web/src/helpContent.js` | **Wait:** #42 (final UI shell). |
| agent-governance-LAB | `server/src/cast.js`, `mockTable.json` | Open #41 and #42: check their files first. |
| agent-audit-trail-LAB | `server/src/cast.js` | **Wait:** #39 (final UI conversion); #38 also open. |
| agentcore-pingone-demo-LAB | `server/src/cast.js` | Open #6 (JsonView re-vendor) does not clash. |
| cedar-in-privilege-LAB | `server/src/stories.js` | Tests run from the root (`npm test`: server, web and repo). |
| verify-transactions-LAB | `server/src/storyData.js` | |
| hitl-mfa-lab-LAB | `server/src/cast.js`, `server/src/policyData.js`, `web/src/AgentRunTab.jsx`, `web/src/App.jsx` | The refunds story stays (`docs/HITL-FINAL-UI-TARGET.md` §4). |

### Batch 4: pinned labs, lab text only, last (owner decision 2026-12-05), 3 labs

Swap the brand in each lab's own code, data and docs. Leave everything else exactly as it is; each of these is a separate step for the owner's go and is **not** part of the PR.

| Lab | Where the brand lives | Leave alone |
|---|---|---|
| airguard-LAB | `data/handoff.json`, `data/replies.json`, `data/usecases.json`, `content-pack.json`, `scripts/build-content-pack.mjs`, `scripts/e2e.mjs`, `scripts/gen-scenes.mjs` | The repo, folder, shelf entry id, ports 7832/7834 and proxy path; the PingOne apps "Meridian Air LAB Sign-in/Agent" and the `/meridian-air/` route, and `scripts/owner/pingone-real-setup.mjs` and `scripts/owner-setup.test.mjs`, which name them (changing them would create new tenant objects); `CHANGELOG.md`; `video/` and `releases/`. If a test pins caption text against a released video, keep that text and list it. Open #40 (ci) does not clash. |
| muse-LAB | `server/src/connectorInfo.js`, `connectorName.js`, `index.js`, `stories.json`, `.env.example` | The hosted Secret `MUSE_CONNECTOR_AIRLINE`; flight ids `SH101..` (AI-DEMO2 gateway data is keyed by them). **Wait:** #66 (chat driver); #37 and #39 also open. |
| privilege-a2a-anthropic-demo-LAB | `src/mcp-server/data.ts`, `src/main-agent/prompts.ts`, `ui.ts`, `awsTab.ts`, `src/aws-agent-mock/app.ts`, `src/worker-agent/index.ts` | TypeScript, no `server/src`: copy the brand into `src/brand/` and make its root test (`tsx --test test/*.test.ts`) collect it. SE cluster images (`workeragentdemo`, `mcpdemo`), the released video cuts and the GitHub release. **Wait:** #89 (chat driver). |

## 4. Not in this handoff

- **agent-registry-demo-LAB:** "AirGuard" appears only in its dated conversion records. Its travel default is a step-3 item.
- **Step 3, leftovers on older names** (diagram-studio, intent-par-inspector, observability-run, p1az-inspector, pingone-signin, poppy-demo, poppy-verification, and the other open rows of the 2026-11-28 spec's "Remaining work" table): a later handoff.
- **Step 4, outside the labs:** Demo Shelf tile names (demo-shelf-LAB), `~/Development/STANDALONE-RULES.md` rule 10, the Learning Hub packs.
- Container rebuilds, the shared checkout's submodule folders, and the `aeroguard-agent-governance-LAB` pin past `a3dc31f7`: the owner's.

## 5. Report back

After each batch: one table with lab, PR link, tests (Air or local, pass counts), browser check, JSON exceptions, goldens re-recorded (brand-only count), labs skipped and why. Never claim a lab done without its test output.
