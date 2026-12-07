# Handoff: swap AirGuard Airlines for PingAir Airlines in 58 labs (2026-12-05)

> **Start from [`HANDOFF-2026-12-07-pingair-finish.md`](HANDOFF-2026-12-07-pingair-finish.md)** (2026-12-07), which follows [`HANDOFF-TEMPLATE.md`](HANDOFF-TEMPLATE.md) and says which labs to do now. This page stays its recipe (§1) and per-lab notes (§3); its section numbers do not change.

Written for: the building agent (Kimi Pro) that works alone, one lab at a time, and cannot ask the author questions. The coordinating session wrote this page and does not build these labs. **Owner:** curtismu7.

**What this is.** The family's fictional airline is now **PingAir Airlines** (short name **PingAir**). The name lives in one shared file, `shared/brand/airlineBrand.js`; each lab copies that file and reads the name from it, so the next rename is a shared edit plus a re-copy. Three pilot labs are done and merged (privilege-rate-limit-LAB #13, gateway-suite-LAB #33, aeroguard-agent-governance-LAB #93) and pinned (AI-DEMO-Standalone #947). This page covers **step 2 of the rollout: the 58 labs that still say AirGuard Airlines on `main`** (sweep of 2026-12-05). The contract is the spec, `docs/specs/2026-12-05-pingair-brand.md` (criteria 1 to 8, unhappy paths, out of scope): read it first. The older airline spec `docs/specs/2026-11-28-airline-default-fleet.md` still holds for everything except the name (canonical cast, vertical id `airlines`, its recipe notes and traps).

**Tier 2.** One PR per lab; an independent review of each diff; merge only on the owner's "merge N".

## 0. Rules (repeat them to any subagent you start)

1. **Worktrees only.** Each lab: a new worktree on its own branch `feat/pingair-brand`, from that lab's `origin/main`, with a unique folder (for example `~/Development/pingair-swap-wt/<lab>`). Never edit the shared checkout `~/Development/AI-DEMO-Standalone` or its `standalone/<lab>` folders (ignore the stray `standalone/coding-agents-LAB-cursor-mock/` folder). Output you don't commit (screenshots, logs) goes in `$TMPDIR`.
2. **GitHub account `curtismu7` only** (`gh auth status`; `gh auth switch --user curtismu7` first if needed). Take each lab's repo name from `git -C <lab> remote get-url origin`, not from the folder name (`intent-console-lab-LAB` is the repo `intent-console-LAB`; the folder `agent-preferences-lab` has no `-LAB`). **No AI attribution anywhere**: no "Generated with ..." line and no `Co-Authored-By` trailer in a commit, PR body, comment or file. Commit with `git -c user.name=curtismu7 -c user.email=49688644+curtismu7@users.noreply.github.com commit` (a fresh clone picks up a corporate email otherwise). Stage files by name, never `git add -A`. Never force-push, never `git stash`, never `pkill -f`, never kill a process by port.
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

1. **Check for a clash first.** `gh pr list -R curtismu7/<repo>` and `gh pr diff <n> -R curtismu7/<repo> --name-only` for each open PR. If an open PR converts the shell, adopts the chat driver, or touches files you will change (cast, story or vertical data, README, talk track), **skip the lab this round**, list it in your report, and come back after that PR merges. Section 3 names the ones open on 2026-12-05.
2. **Copy the three files unchanged**, byte for byte, with no editor in between:
   `for f in airlineBrand.js airlineBrand.test.mjs brand.sha256; do git -C ~/Development/AI-DEMO-Standalone show 1f764b44:shared/brand/$f > <dest>/$f; done`
   The destination is `server/src/brand/`, and also `web/src/brand/` only if web code needs the name and cannot import the server copy (most web tests can, as privilege-rate-limit does: `import { AIRLINE } from '../../../server/src/brand/airlineBrand.js'`). A web-only lab (no server pack) uses `web/src/brand/` only. In a lab whose vendored-files rule forbids lab code under a vendored name, add one line to its `CLAUDE.md` naming `brand/` as a copied shared package.
3. **Make the copied test run, and prove it.** The test output in the PR must show `airlineBrand.test.mjs` passing.
   - A `server/package.json` with `node --test test/*.test.js` becomes `node --test test/*.test.js src/brand/*.test.mjs` (keep any flags such as `--test-concurrency`).
   - Labs that run server tests **from the repo root** (agent-session-guard, cedar-in-privilege: no `server/package.json`) add `server/src/brand/*.test.mjs` to the root `test:server` glob.
   - Vitest collects `.mjs` tests only if its `include` allows it. Where a web config sets `include` (attack-gallery, agent-session-guard projects, cedar-in-privilege, cimd, pingfederate, pingone, verify-transactions, and check any other), add the brand path or `.mjs` to it, or keep the copy server-side only.
   - **Tests pin the test script.** `git grep -n "scripts.test\|\"test\":" -- '*test*'` before you change it. Known pins: `server/test/repo.test.js` in personal-agents, privilege-model-armor, privilege-semantic-cache and q4-targets (anchored with `$`); `hostile-mcp server/test/hardening.test.js`; `static.test.js` in privilege-bedrock-assume-role and privilege-model-fallback; `ciba-approval-sequence scripts/repo.test.mjs`. Update the pin in the same commit.
4. **Replace every literal.** The brand becomes `AIRLINE.name` (full name, titles and first mention) or `AIRLINE.shortName` (everyday use). Emails use `airlineEmail('emma.hartley')`; flight ids use `flightNumber(n)` (`AGA101` becomes `PGA101`); every "SkyMiles" becomes `AIRLINE.loyaltyProgram` ("PingAir Miles"; "SkyMiles account" becomes `` `${AIRLINE.loyaltyProgram} account` ``). SkyMiles is a real airline's programme, so it goes everywhere it is shown, including attack text, fixtures and canned replies. Any of the older names in `RETIRED_AIRLINE_NAMES` that a swapped lab still shows goes the same way.
   - **JS packs** (`cast.js` and similar): import `AIRLINE` and set `brand: AIRLINE.name, short: AIRLINE.shortName`. If the lab builds labels like `"AirGuard LLM key"`, use the short name there (privilege-rate-limit's `pack()` takes a `label` that defaults to the short name for the airline pack).
   - **JSON data** (`verticals/airlines.json`, `stories/airlines.json` and the like) cannot import. In order of preference: (a) remove the brand fields from the JSON and have the loader fill them from `AIRLINE` (`{ ...json, brand: AIRLINE.name }`); (b) use the lab's existing token (`{{castBrand}}`) in prose and make sure the loader fills it from `AIRLINE`; (c) only if neither is possible, keep the new literal and add a test that asserts it equals `AIRLINE.name`, and list it in the PR as an exception to criterion 2.
   - **`web/index.html`** titles: use the aeroguard pattern (a3dc31f7): a `%LAB_TITLE%` placeholder filled by a Vite plugin (`order: 'pre'`) in `web/vite.config.js` from `web/src/labTitle.js`, which builds the title from `AIRLINE`. A `package.json` `description` may name the brand in plain text (it cannot import).
   - **Hosts and lowercase identifiers.** Mock hosts and email domains change: `*.airguard.example` becomes the same with `AIRLINE.host` / `AIRLINE.emailDomain` (`` `contractor.${AIRLINE.emailDomain}` ``; `airlineEmail` only builds `local@pingair.example`), and `airguard-demo.invalid` becomes `pingair-demo.invalid`. Lowercase **ids** (role names such as `airguard-booking-reader`, MCP server names, object keys such as `APP_REFS.airguard`, env var names such as `AIRGUARD_ORIGIN`) **stay** unless the page shows them as text; never change an id that a Real path sends, a tenant or Privilege object holds, or a cluster image registers. List every lowercase `airguard` you kept, with the reason, in the PR.
   - **Tests** name the brand only through `AIRLINE` (no `'PingAir Airlines'` string in a test), and build regexes from it with dots escaped (`AIRLINE.emailDomain.replace(/\./g, '\\.')`).
5. **Retired-names test.** If the lab has an airline-default or retired-names test (`airlineDefault.test.js`, `airlines.test.js`, `airguard.test.js`, `retired-names.test.js`), **add** `findRetiredNames()` over the rendered airline run (catalog, answers, traces, story text, generated files) and expect `[]`. **Never drop entries** from a lab's own list of old names: those lists also hold non-airline names (Fabrikam, Harbor, Vellum, Tessera, SkyHigh) that `RETIRED_AIRLINE_NAMES` does not. If the lab has no such test, add one. A scan of shipped files must skip the vendored brand folders by exact path (`path.join(ROOT, 'server/src/brand')`, and `web/src/brand` if present), not by a bare folder name: the brand file itself lists the retired names. Rename a test file named after the old brand (`airguard.test.js` becomes `airline-brand.test.js`) only if nothing else references the name.
6. **Generated files are regenerated, never hand-edited:** `content-pack.json`, `mockTable.json`, `docs/talk-track.md`, `consoleTable.json`, `data/usecases.json` (airguard-LAB: `scripts/gen-scenes.mjs`). Use the lab's own build script (`npm run` lists them) and run its drift tests. **Goldens:** the hostile-a2a and hostile-mcp goldens (sha256 of the AI-DEMO2 source server's output) and privilege-demo's Cedar goldens carry no brand: **the swap must not change them**; a changed hash means you touched a hostile payload or a policy: revert that part. A lab with a brand-bearing golden and a re-record script may re-record only if every changed line is a brand swap (paste the count, "N of N changed lines are brand-only"); otherwise stop and report the lab.
7. **Docs.** README, CLAUDE.md, `customer.config.example.json`, the talk track and user-facing docs (`docs/*.md` that describe the lab today, `docs/shelf-entry.json`) name PingAir Airlines. **Do not edit history:** dated specs (`docs/specs/2026-*`), `docs/FINAL-UI-CONVERSION.md`, `CHANGELOG.md` entries already written and other dated records keep the name they had (add a new CHANGELOG entry if the lab keeps one). Do not touch `video/` or `releases/` (released videos are not re-recorded), except airguard-LAB's `video/captions.md` (section 3, batch 4).
8. **Check.** The tables in section 3 are a starting point; **the grep decides.** This must print nothing, or only hits you justify one by one in the PR:
   `git grep -n -I -E "PingAir|AirGuard|AeroGuard|Larkspur|airguard\.example|SkyMiles|AGA[0-9]" -- . ':!**/brand/**' ':!docs/specs/**' ':!**/FINAL-UI-CONVERSION.md' ':!CHANGELOG.md' ':!video/**' ':!releases/**' ':!README.md' ':!CLAUDE.md' ':!docs/**'`
   (prose docs may name PingAir in text: grep them separately for the old names only). Then:
   - the lab's full tests (Air first), showing `airlineBrand.test.mjs` passed;
   - the spec's unhappy paths: a `customer.config.json` override of the brand still renders; an unknown vertical falls back to `airlines` and shows PingAir Airlines; a story naming an undefined tool fails the lab's token test (if it has one);
   - start the lab in Mock (rule 4) and open the default page at 1600px and 375px, dark and light: it shows PingAir Airlines and the name wraps, not clips, at 375px; read the screenshot. This local Mock run **replaces** criterion 3's lab-proxy screenshot, because the lab's container runs the old code until the owner rebuilds it after merge: say so in the PR;
   - criterion 1's `node scripts/fleet-drift.mjs --lab <lab> --json` reads the lab's `origin/main`, so it can only show `brand` CURRENT after merge: instead `diff` your three copies against `git show 1f764b44:shared/brand/<f>` and paste that it printed nothing.
9. **Independent review.** A fresh subagent gets the diff (`git diff origin/main...`), the spec path and this page, not your summary. Fix what it finds, re-run the tests.
10. **PR.** Title `Brand: PingAir Airlines from the shared brand file`. Body: the shared commit `1f764b44`; criteria 1 to 8 of the spec, each with its evidence (test output lines, grep output, screenshot description); where the tests ran (Air or local); any JSON exception (4c), kept lowercase ids (4), kept strings and why. Then update the status file (rule 9).

## 2. Protected (any lab)

Repo, folder, image, container and lab-proxy path names (`airguard-LAB`, `/airguard/`, `aeroguard-...`), shelf ids and ports; Privilege doors, keys and policies (`AI-DEMO2/privilege/NAMING-CONVENTION.md`); PingOne and PingFederate tenant objects and the scripts that name them; Bitwarden item names; protocol names and scopes; Real-mode identifiers, payloads and behaviour; released videos; SE cluster images; `video/` and `releases/` (one exception, airguard-LAB `video/captions.md`). Vertical id `airlines` stays (an existing `airline` alias stays too). Finance, health and retail packs keep their own brands (Fabrikam Bank, Contoso Health, Northwind Retail and the like).

**Update 2026-12-07 (owner):** two labs were renamed in their repo, folder, container, shelf id and proxy path: `aeroguard-agent-governance-LAB` is now `pingair-agent-governance-LAB` (`/pingair-agent-governance/`) and `airguard-LAB` is now `pingair-airline-LAB` (`/pingair-airline/`, was `/meridian-air/`); the old paths 301 to the new ones (spec `docs/specs/2026-12-07-pingair-lab-rename.md`). For batch 4, take the airline lab's repo name from its remote (`curtismu7/pingair-airline-LAB`); do not change its technical names back. Every other lab keeps its names.

## 3. The labs, in batches

Do the batches in order; within a batch any order. After the owner merges a batch, open **one** pin PR in AI-DEMO-Standalone for it (new worktree, `git update-index --cacheinfo 160000,<full sha of the lab's origin/main>,standalone/<folder>` per lab, no `VERSION` bump unless the owner asks), like #947. "Wait" means an open PR on 2026-12-05 that the swap would clash with (recipe step 1): re-check it when you reach the lab. "Where the brand lives" lists the main places beyond README, CLAUDE.md, `customer.config.example.json`, the content pack and the talk track; it is not complete, the grep (recipe 8) is.

### Batch 1: JS cast pack (the privilege-rate-limit pattern), 20 labs

| Lab (folder) | Where the brand lives | Note |
|---|---|---|
| a2a-lab-LAB | `server/src/cast.js` | |
| agent-identity-academy-LAB | `server/src/cast.js`, `server/diagrams/aia-digital-assistant.json` | |
| agent-preferences-lab | `server/src/cast.js` | Folder has no `-LAB`; repo name from the remote. The page never showed the brand (2026-11-28 spec, group A): render it, with a test that reads the rendered page. |
| ai-policies-LAB | `server/src/cast.js` | |
| ciba-approval-sequence-LAB | `server/src/cast.js`, `web/src/App.jsx` | `scripts/repo.test.mjs` names the brand and pins the test script. |
| coding-agents-LAB | `server/src/cast.js` | |
| data-protection-LAB | `server/src/cast.js`, `server/src/mockTable.json` (generated) | |
| federated-identity-LAB | `server/src/cast.js`, `server/src/mockTable.json` (generated) | Open #7 (stylesheet re-pin) does not clash. |
| intent-purpose-behaviour-LAB | `server/src/cast.js` | |
| mcp-gateway-lab-LAB | `server/src/cast.js` | |
| mcp-surface-LAB | `server/src/cast.js`, `server/src/mockTable.json` (generated) | Open #34 (Help dialog) does not clash. |
| observability-LAB | `server/src/cast.js` | Not observability-run-LAB (that one is step 3). |
| p1-third-party-exchange-LAB | `server/src/cast.js` | |
| pingcli-LAB | `server/src/cast.js` | |
| pingone-events-LAB | `server/src/cast.js` | |
| privilege-google-secrets-LAB | `server/src/cast.js` | |
| privilege-owasp-lab-LAB | `server/src/cast.js` | |
| saas-access-LAB | `server/src/cast.js` | Its `airlines.test.js` lists Meridian Air as retired: keep the list, add `findRetiredNames`. |
| salesforce-privilege-LAB | `server/src/cast.js` | Open #8 (run observability) does not clash. |
| secrets-vault-LAB | `server/src/cast.js`, `web/src/helpContent.js` | |

### Batch 2: JSON vertical or story data (recipe 4, JSON), 19 labs

| Lab | Where the brand lives | Note |
|---|---|---|
| aggregate-entitlement-LAB | `web/src/data/verticals/airlines.json` | Web-only pack: the brand copy goes in `web/src/brand/`. |
| mcp-tools-LAB | `web/src/data/verticals/airlines.json` | Same. |
| personal-agents-LAB | `server/src/data/verticals/airlines.json` | `repo.test.js` pins the test script. |
| privilege-bedrock-assume-role-LAB | `server/src/data/verticals/airlines.json` | `static.test.js` pins the test script. |
| privilege-model-armor-LAB | `server/src/data/verticals/airlines.json` | `repo.test.js` pins the test script. |
| privilege-model-fallback-LAB | `server/src/data/verticals/airlines.json` | `static.test.js` pins the test script. Open #15 does not clash. |
| privilege-semantic-cache-LAB | `server/src/data/verticals/airlines.json` | `repo.test.js` pins the test script. |
| q4-targets-LAB | `server/src/data/verticals/airlines.json` | `repo.test.js` pins the test script. |
| progressive-trust-ladder-LAB | `server/data/stories/airlines.json`, `server/data/talk-track.json` | Open #30 (ci) does not clash. |
| cimd-LAB | `stories/airline.json`, `stories/airlines.json` | Keep the `airline` alias. Web Vitest `include` is set. |
| pingfederate-LAB | `stories/airlines.json`, `web/src/testApi.js` | Web Vitest `include` is set. |
| pingone-LAB | `stories/airlines.json`, `server/src/customer.js`, `web/src/testApi.js` | Web Vitest `include` is set. |
| mcp-auth-conformance-LAB | `server/data/verticals.json`, `server/data/talk-track.json` | |
| jit-lab-LAB | `server/data/stories.json`, `server/src/cast.js` | **Wait:** #36 (chat-driver sweep). |
| obo-lab-LAB | `server/data/stories.json`, `server/src/cast.js` | Open #32 does not clash. |
| jev-lab-LAB | `server/data/scenarios.json`, `server/src/corpora.js`, `server/src/decisions.js` | |
| hostile-a2a-LAB | `web/src/data/verticals/airlines.json`, `server/src/customer.js` | Goldens must not change (recipe 6). |
| hostile-mcp-LAB | `web/src/data/verticals/airlines.json`, `server/src/gateway-fixtures.js`, `server/src/session.js`, `web/src/helpContent.js`, `web/src/pages/Run.jsx`, `web/src/story/stories.js` | Goldens must not change. `retired-names.test.js` exists (keep its list). `AIRGUARD_ORIGIN 'mcp://airguard-demo.invalid'`: the value becomes `pingair-demo.invalid`, the variable name stays. `hardening.test.js` pins the test script. Open #36 (ci) does not clash. |
| privilege-demo-LAB | `web/src/data/verticals/airlines.json`, `server/src/customer.js`, `web/src/customer.js`, `web/src/story/stories.js`, `web/src/story/useStoryPrefs.js` | Tests run under Vitest in both workspaces; Cedar goldens must not change. Open #49 (ci) does not clash. |

### Batch 3: brand in story or flow code, 16 labs

| Lab | Where the brand lives | Note |
|---|---|---|
| agent-mcp-door-demo-LAB | `server/src/flow.js` | Its `flow.test.js` keeps its own old-name list (Skyline Air, Fabrikam, Harbor, Vellum, Tessera, SkyHigh): keep it, add `findRetiredNames`. Open #8 does not clash. |
| personal-agent-demo-LAB | `server/src/flow.js` | |
| agent-session-guard-LAB | `server/src/tools.js`, `web/src/AgentRunTab.jsx`, `content/customer-story.fixture.json`, `docs/shelf-entry.json` | Tests run from the root; Vitest uses projects with `include`. |
| no-tool-no-promise-LAB | `content/stories.json`, `server/src/customer.js`, `server/src/scenarios.js`, `web/src/App.jsx`, `web/src/components/Story.jsx` | |
| attack-gallery-LAB | `server/src/catalog.js`, `parties.js`, `runner.js`, `world.js`, `web/src/data/verticals/airlines.json`, `web/src/data/diagram.js`, `web/src/helpContent.js`, `web/src/pages/GalleryPage.jsx`, `web/src/wire/wire.js`, `scripts/e2e.mjs` | SkyMiles appears in attack text and `docs/attack-catalog.md` (not history: swap it). Web Vitest `include` is set. |
| ai-demo-standalone-LAB | `server/src/cast.js`, `explain.js`, `hops.js`, `pdpData.js`, `policyData.js` | |
| intent-console-lab-LAB | `server/src/cast.js`, `doctor.js`, `intents.js`, `story.js`, `server/diagrams/intent-resolution.json`, `web/src/components/EncoderProbe.jsx`, `Resolver.jsx` | Repo is `intent-console-LAB`. **Wait:** #14 (final UI conversion). |
| customer-agent-LAB | `server/src/cast.js`, `server/src/verticalText.js`, `data/replies.json`, `web/src/components/AgentColumn.jsx`, `web/src/testFixtures.js`, `scripts/e2e.mjs` | Open #56 (live evidence) does not clash. Keep the Real switch to Banking. |
| delegation-lab-LAB | `server/src/cast.js`, `web/src/helpContent.js`, `package.json` | **Wait:** #39 (final UI conversion). |
| gateway-claims-LAB | `server/src/cast.js`, `server/src/consoleTable.json`, `web/src/helpContent.js` | **Wait:** #42 (final UI shell). |
| agent-governance-LAB | `server/src/cast.js`, `server/src/mockTable.json` (generated), `web/src/helpContent.js` | **Wait:** #41 (touches README and talk track); #42 also open. |
| agent-audit-trail-LAB | `server/src/cast.js` | **Wait:** #39 (final UI conversion); #38 also open. |
| agentcore-pingone-demo-LAB | `server/src/cast.js` | Open #6 (JsonView re-vendor) does not clash. |
| cedar-in-privilege-LAB | `server/src/stories.js` | Tests run from the root (`npm test`: server, web and repo); web Vitest has an explicit `include` list. |
| verify-transactions-LAB | `server/src/storyData.js` | Web Vitest `include` is set. |
| hitl-mfa-lab-LAB | `server/src/cast.js`, `server/src/policyData.js`, `web/src/AgentRunTab.jsx`, `web/src/App.jsx` | The airline pack reads `AIRLINE`. **Owner decision 2026-12-05:** its other packs, now named after the old brand (`retail` 'AirGuard Airline', `health` 'AirGuard Clinics', `finance` 'AirGuard TravelPay', all with agent `flight-recovery-agent` and host `airguard`, in `server/src/cast.js:11-14` and `web/src/App.jsx:37-40`), go back to their own brands as they were before the AirGuard change: retail `Northwind Retail` / `orders-agent` / host `northwind`; health `Contoso Health` / `claims-agent` / `contoso`; finance `Fabrikam Bank` / `payments-agent` / `fabrikam` (`git log -S"AirGuard Clinics" -- server/src/cast.js` shows the earlier file). The refunds story stays (`~/Development/AI-DEMO-Standalone/docs/HITL-FINAL-UI-TARGET.md` §4; that file is in the meta repo, not the lab: do not edit it in the lab PR). |

### Batch 4: pinned labs, lab text only, last (owner decisions 2026-12-05), 3 labs

Swap the brand in each lab's own code, data and docs. Everything in "Leave alone" is a separate step for the owner's go and is **not** part of the PR.

| Lab | Where the brand lives | Decisions and leave alone |
|---|---|---|
| airguard-LAB | `server/src/cast.js`, `data.js`, `health.js`, `policy.js`, `situations.js`, `story-captions.js` (reads captions), `web/index.html`, `web/src/App.jsx`, `RunPanel.jsx`, `testFixtures.js`, `data/handoff.json`, `data/replies.json`, `data/usecases.json` (generated by `scripts/gen-scenes.mjs`), `content-pack.json`, `scripts/build-content-pack.mjs`, `scripts/e2e.mjs`, `docs/shelf-entry.json`, both `package.json` descriptions | **Swap `video/captions.md`** (the live Story reads it; `server/test/brand.test.js` checks its header): the released video cuts stay as recorded, the next recording will say PingAir. **Keep the two Real tool-call strings** in `server/src/realGate.js` (lines 92 and 104, "AirGuard Airlines ... (Real)"): Real mode is untouched; list them as kept. Leave alone: the repo, folder, shelf entry id, ports 7832/7834 and proxy path; the PingOne apps "Meridian Air LAB Sign-in/Agent" and the `/meridian-air/` route, and `scripts/owner/pingone-real-setup.mjs` and `scripts/owner-setup.test.mjs`, which name them (changing them would create new tenant objects); the Bitwarden item names in `scripts/owner/llm-keys-setup.md`; `CHANGELOG.md`; the rest of `video/` and `releases/`. **Wait:** #46 (touches `CLAUDE.md`, `server/src/real.js`, `flow.js`); #40 (ci) does not clash. |
| muse-LAB | `server/src/connectorInfo.js`, `connectorName.js`, `index.js`, `stories.json`, `.env.example`, `web/src/ConnectMuseAi.jsx` (a second `DEFAULT_AIRLINE`), `web/src/diagrams/muse-runtime-b.json`, `web/public/how-agent-connect-works.html`, `docs/setup-agents.md` | **Swap the connector defaults** (owner): `DEFAULT_AIRLINE` in code and `MUSE_CONNECTOR_AIRLINE` in `.env.example` become PingAir Airlines; they feed the Real copy-paste prompt and the tool descriptions (`server/src/pf-resource.js`). Say in the PR that the hosted copy keeps saying AirGuard until the owner changes the hosted Secret `MUSE_CONNECTOR_AIRLINE` (a separate step). Leave alone: that Secret, flight ids `SH101..` (AI-DEMO2 gateway data is keyed by them). **Wait:** #66 (chat driver); #37 and #39 also open. |
| privilege-a2a-anthropic-demo-LAB | `src/mcp-server/data.ts`, `src/main-agent/prompts.ts`, `ui.ts`, `awsTab.ts`, `src/aws-agent-mock/app.ts`, `src/worker-agent/index.ts` | TypeScript with `strict`, `include: ["src/**/*.ts"]` and no `allowJs`; the build copies only `src/vendor` to `dist/`. So: copy the brand into **`src/vendor/brand/`**, add a `src/vendor/brand/airlineBrand.d.ts` declaring the exports (or set `allowJs`), add `node --test src/vendor/brand/*.test.mjs` to the root test script, and prove it compiles and loads: `npm run build`, then for each compiled file that imports the brand, `node --input-type=module -e "await import('./dist/<path>.js')"` loads without error (the containers run `dist/mcp-server`, `dist/worker-agent` and `dist/aws-agent-mock`; never start or restart them). Leave alone: the MCP server name `airguard-access-tools` and role names such as `airguard-booking-reader` (the SE cluster image registers them), SE cluster images (`workeragentdemo`, `mcpdemo`), the released video cuts and the GitHub release. **Wait:** #89 (chat driver). |

## 4. Not in this handoff

- **agent-registry-demo-LAB:** "AirGuard" appears only in its dated conversion records. Its travel default is a step-3 item.
- **Step 3, leftovers on older names** (diagram-studio, intent-par-inspector, observability-run, p1az-inspector, pingone-signin, poppy-demo, poppy-verification, and the other open rows of the 2026-11-28 spec's "Remaining work" table): a later handoff.
- **Step 4, outside the labs:** Demo Shelf tile names (demo-shelf-LAB), `~/Development/STANDALONE-RULES.md` rule 10, the Learning Hub packs, `docs/HITL-FINAL-UI-TARGET.md` §4.
- Container rebuilds, the shared checkout's submodule folders, the muse hosted Secret, and the `aeroguard-agent-governance-LAB` pin past `a3dc31f7`: the owner's.

## 5. Report back

After each batch: one table with lab, PR link, tests (Air or local, pass counts, `airlineBrand.test.mjs` shown), browser check, JSON exceptions, kept strings and ids, labs skipped and why. Never claim a lab done without its test output.
