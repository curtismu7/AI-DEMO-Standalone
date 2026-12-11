# Handoff: build graphql-field-access-LAB, Mock first, Real wired and stub-tested (2026-12-09)

Written for: the building agent (Kimi Pro, GLM or a Claude agent). You work alone and cannot ask questions. Where this page says "stop", write `BLOCKED: <question>`, change nothing more on that step, and continue with the next step that does not depend on it.

**Owner:** curtismu7. Owner's words, 2026-12-09: "Build the lab: with these findings".

**Tier 1, demo lab.** Prototype until the owner says it ships. Tests first.

**The contract:** `docs/specs/2026-12-09-graphql-field-access-lab.md` (AI-DEMO-Standalone PR #1227, branch `docs/graphql-field-access-lab-spec`; read it from `/Users/cmuir/Development/AI-DEMO-Standalone-wt/graphql-spec/docs/specs/`). Where this page and the spec disagree, the spec wins, and you write BLOCKED.

## The prompt the owner pastes
Read `/Users/cmuir/Development/AI-DEMO-Standalone/docs/HANDOFF-TEMPLATE.md` (on main) and follow its sections 1, 1a and 3 as standing rules, then read this page and do what it says. You cannot ask questions: write BLOCKED with the question and continue. Never merge, never create a GitHub repo.

## 0. What "done" means
1. A new local git repo (not on GitHub) at `/Users/cmuir/Development/graphql-field-access-LAB-wt/build`, branch `feat/initial`, with clean history, committed in steps (core, web, integration) with test counts in each message.
2. The lab opens on the Console and Show details opens Agent + Evidence (rule 17), Mock and Real both wired (section 3), the dancing Ping mark while the agent waits (rule 18).
3. All spec acceptance criteria that do not need the cluster pass; criteria that need it are listed as BLOCKED.
4. Full tests pass (counts pasted), browser proof done (section 5), an independent review by the opencode `reviewer` subagent run on the saved diff with its open findings listed.
5. `docs/measured-2026-12-09.md` exists (section 2, step 1).

## 2. The work
1. **Measured file.** Copy the spec's two "Measured" sections and the case traps into `docs/measured-2026-12-09.md` in the new repo, dated, and mark what was NOT observed: the access-policy rule's own refusal text, the agent key's field rules, and the depth, alias and directive limit messages. The Mock models only what is measured; anything else is labelled "lab assumption" on screen.
2. **Core.** A pure GraphQL policy engine in `server/src/`, no network: parse the query with the `graphql` package (vet it first: maintained, MIT, no advisories; say so in the PR), then apply three layers. Application policy: allowed root fields (empty = all; typed `query:x` / `mutation:y` entries), denied fields (a bare name at any depth, a dotted path from the root field), block `__schema`/`__type`, optional `__typename`, max depth, aliases, root fields, directives. Access-policy rule: its own two lists, and it only narrows (the application's lists apply underneath). Agent key layer: one more narrowing layer, labelled the lab's assumption. Names are case-sensitive and match the schema's spelling.
3. **Refusals quote the gateway's words** exactly as measured, HTTP 422 in the Real path, for example `field "passportNumber" is denied`, `field path "passengers.loyaltyId" is denied`, `field "changeSeat" is not allowed on mutation (operation "mutation(unnamed)")`, `introspection of __schema is not allowed`, `operation "query(unnamed)" exceeds maximum root fields 3 (found 4)`. A denied field is refused when aliased or reached through a fragment. Per field, the Mock also names the deciding layer, which the real gateway does not say: label that column "lab view".
4. **Agent and presets.** A PingAir passenger-service agent turns each preset into a GraphQL query (a fixed table in Mock, no LLM). Presets cover: a booking lookup, passenger names, a denied field at depth 2, the dotted denial, a mutation, introspection, four root fields, a fragment and an alias of a denied field.
5. **UI.** Shared kit, never hand-built (rule 17): Console first, Show details = Agent + Evidence, one mounted agent. Evidence shows, per requested field, allowed or blocked, the layer, and the message. The three layers are editable; Reset restores the starting rules (acceptance criteria 2 to 4). Starting rules: app allow `flight myBooking passengers`; deny `passportNumber email passengers.loyaltyId`; rule and key empty.
6. **Standard lab gates** (spec criterion 7): `GET /api/health` returning `demo-health/1`, doctor, Reset, talk track, content pack, shelf entry file, conformance `--new`, gitleaks, history scan 0. Loopback-only bind; use port 7853 in your own compose file; do NOT register it on the board or the shelf (the owner does that at ship time). Run `node ~/Development/demo-kit-base/scripts/conformance.mjs <repo> --new` and paste the result.

## 3. Privilege doors and Real mode
Doors the lab uses (names per `AI-DEMO2/privilege/NAMING-CONVENTION.md`, which you read first): `lab-graphql-full`, `lab-graphql-limited`, `lab-graphql-blocked`; keys `lab-graphql-key`, `lab-graphql-guest-key`; policies `<door>-permit`, `<key>-grant`. None exist yet: **BLOCKED: owner, Real needs those doors, keys and an in-cluster GraphQL backend** (the SE gateway nodes cannot reach this Mac). Do not create them. Real still has to be wired and stub-tested: a Real run posts the generated query to `GRAPHQL_DOOR_URL` (env name only; no value in the repo) with the bearer from `GRAPHQL_AGENT_KEY`, treats HTTP 422 as the gateway's refusal and quotes it, treats 502 as "allowed by policy, backend unreachable" only when the door says so, and tests drive it with every upstream stubbed (each test fails if the Real branch is removed). Real is locked with a reason when its settings are missing; netguard allows only the configured door host during a Real run. In your report list the doors so the owner can run `gw-policy-check.sh` before the first take. Report line: `Real: wired and stub-tested (<n> Real tests) | BLOCKED: <what>`.

## 4. Checks before you say done (paste the output)
```
air-test <worktree> -- npm test
node ~/Development/demo-kit-base/scripts/conformance.mjs <repo> --new
gitleaks detect --no-banner
```
Build the Docker image from your worktree and run it with `docker run` on a free loopback port under a name of your own, no env file, Mock; paste `GET /api/health` and `GET /api/info` (it must say mock); stop and remove only your container.

## 5. Browser proof
Through `http://127.0.0.1:<your port>/` (no proxy route exists yet): every preset, light and dark, 1600px and 375px, long and empty inputs; screenshots in `$TMPDIR`, read by you.

## 6. Stop here and report
No repo creation, shelf entry, proxy route, submodule, release or merge. Report: the local repo path and commits, test counts, checks' output, screenshot paths, every `BLOCKED`/`PARKED`, the doors list, the `Real:` line.

## 7. Traps already hit in this family
- Builders merged their own PRs; there is no PR here, and you never merge.
- A handoff or doc that quotes the attribution phrases fails a lab's attribution test: describe the rule in other words.
- The console shows names capitalised but stores what was typed; the gateway matches names case-sensitively against the schema's spelling. Never lowercase or capitalise a name for the user.
- A 502 from the gateway can mean "passed the policy, backend unreachable", not a failure of the policy.
