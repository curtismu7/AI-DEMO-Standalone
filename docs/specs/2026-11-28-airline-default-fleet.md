# Airline default across the labs: spec

**Status:** agreed (owner, 2026-11-28, in chat); scope widened 2026-11-30 (section "Decisions (owner, 2026-11-30)")   **Owner:** curtismu7

> **Brand superseded 2026-12-05:** the airline is now **PingAir Airlines** (short: PingAir), read from `shared/brand/airlineBrand.js`, and `castMoney` is "PingAir Miles account" (was "SkyMiles account"). See [2026-12-05-pingair-brand.md](2026-12-05-pingair-brand.md). Everything else in this spec still holds.

## Goal
Make "AirGuard Airlines", a fictional airline, the default business story in every lab that has one, so the family tells one consistent story (the A2A lab did this in PR #81). Protocol, token, diagram, tool and launcher labs have no business story and are left alone.

## Decisions (owner, 2026-11-28)
1. **Add a fourth vertical pack: airlines.** STANDALONE-RULES rule 10 ("3 vertical packs") is amended to "vertical packs (finance, health, retail, airlines)". The three existing packs stay.
2. **One airline name everywhere: AirGuard Airlines** (owner, 2026-11-28, after AeroGuard Air and Meridian Air were each considered). The earlier "Meridian Air" (A2A lab, and the pilots gateway-suite, attack-gallery, privilege-demo) is renamed to AirGuard Airlines, as are Skyline Air, Northwind Air, Meridian Journeys, Contoso Air and Tessera Travel (rename-only wave). Not renamed by this change, each needing its own decision: meridian-air-LAB and muse (named for the earlier brand), Appfire's Larkspur Air (a customer-specific treatment) and meridian-a2a-hop (Meridian Pay, a payments story with real tenant objects).
3. **Vertical id `airlines`, host `airguard`** (no hyphen, like the other packs' hosts; emails `@airguard.example`). A lab that already uses `airline` keeps it as an alias.
4. **Scope: all feasible labs.** Order: pilot, then waves (see the table); labs pinned by a released video, a tenant object or a protocol scope go last and may stop for a decision.

## Canonical vocabulary (so 60 labs read as one airline)
Start from the token shape of the full pack in `meridian-air-LAB/server/src/cast.js` (`airlines`), with castBrand AirGuard Airlines and castHost `airguard` (that lab still carries the earlier brand until it is renamed): castUser emma.hartley, castUser2 noah.reyes, castOwner2 grace.okafor, castAgent passenger-chat-agent, castAgent2 rebooking-specialist, castAgent3 rogue-travel-bot, castAdmin priya.nair, castMoney "SkyMiles account", castReadTool get_itinerary, castWriteTool issue_refund, castSensitiveTool get_member_profile, castA2aTool request_rebooking, castAsset booking, castAction refund, castGroup gold-tier.
For access-review labs use the A2A lab's world (`privilege-a2a-anthropic-demo-LAB/src/mcp-server/data.ts`): people Dana Olsen, Alice Chen, Bob Reyes and the others, `@airguard.example`; resources passenger-records-db, fare-payments-api, flight-manifest-exports, ops-deploy-pipeline; roles passenger-db-admin, passenger-db-reader, manifest-reader, pipeline-admin. Tokens a lab needs beyond these: choose airline nouns in the same style (crew-scheduling API, loyalty API, PSS gateway, check-in kiosk, disruption incident) and add them to the lab's pack, never hard-code.
Every host is `.example` or `.invalid`. No real airline, person, tenant or account.

## Acceptance criteria (each a check, per lab; "where present": a lab may have no pack selector, no web default, no `mockTable.json` or no `customer.config.example.json`; say so in the PR and do the equivalent)
1. `DEFAULT_VERTICAL` (server) and the web default (`useState`/`DEFAULT_PACK`) are `airlines`; a fresh run with no config shows AirGuard Airlines.
2. The lab's own tests pass, with the "exactly three packs" assertions updated to four and the pack-completeness test (no undefined token) covering `airlines`.
3. No finance, health or retail wording leaks into the airline run: a test or grep sweep over the rendered airline text for the old brand strings (Fabrikam, Northwind, Contoso, Harbor, Vellum) finds none.
4. Generated files are regenerated, not hand-edited (`mockTable.json`, `content-pack.json`, talk track), and the lab's drift tests pass.
5. The three older packs still work: selecting each by config renders its own brand (existing tests, plus one for `airlines`).
6. README, CLAUDE.md and `customer.config.example.json` name the airline default.
7. Mock mode needs nothing new; Real mode is untouched.

## Unhappy paths (each needs a check)
- An unknown vertical id falls back to the airline default and does not crash (same as today's fallback).
- A story or scenario that names a tool the airline pack does not define fails the undefined-token test.
- A lab with a checksum or pattern-matched teaching point (PII kinds, intent patterns) keeps the same hit and miss cases with airline wording.
- A saved config that says `finance`/`retail` keeps working.

## Recipe notes from the pilot (2026-11-28)
- Map first: `grep -rn "DEFAULT_VERTICAL\|vertical:\|DEFAULT_PACK" web/src server/src`; check whether "vertical" is a server pack or only a Story skin, whether the header comes from `customer.name`, and whether the Story is rendered at all (story data counts even if not rendered).
- Rename by script with an explicit name map, then compare the old responder's answers with the new for every preset prompt (import `origin/main`'s file into a temp dir, map names back). A test that no preset falls to the generic reply catches missed regexes; do not allow-list known-bad presets without reading why (an allow-list hid a real bug in gateway-suite).
- Add a retired-names sweep test over the rendered run (catalog, answers, traces), not only the pack file; include pronouns where the cast has names.
- Name-heavy labs reuse the A2A lab's PEOPLE map (department, manager, employment type, status), not just the names. Decide ids, token claims and pronouns up front. Keep protocol names and scopes (`accounts:*`).
- A header or title that carries the brand must not leak onto another pack (check `PACK=utility` and the like).
- Tooling: `sed -i` and `\b` are unreliable on macOS, use Python or perl; zsh does not word-split variables; never `git stash` or `pkill -f` (other sessions share them); set `STANDALONE_ENV=/nonexistent/none` for mock runs so the shared `.env` is never read; `air-test` is often unreachable, so say when a run was local.

## Out of scope / protected
- Privilege objects (doors, keys, policies) and anything named by the naming convention: no renames. `privilege-gateway-client`'s `lab-banking-*` doors and `meridian-a2a-hop`'s `meridian-payouts`/`meridian-payments` stay; those labs get a Mock-cast change only, or none.
- Protocol names and real scopes (`accounts:read`, `act.sub`, `NonHumanIdentity`) stay. A story must never name a scope the real token does not carry.
- Real-mode backends outside the repos (the shared banking MCP), the SE cluster deploys, released videos (re-recording is a separate step), Learning Hub packs (rebuilt after the lab merges).
- ~~meridian-a2a-hop stays Meridian Pay. mcp-resource-server gets airline as an added vertical; its banking default stays unless the owner says otherwise.~~ **Superseded 2026-11-30:** both switch to AirGuard Airlines (see the 2026-11-30 decisions). meridian-a2a-hop changes its Mock cast only; its Real tenant objects and Privilege object names stay.

## Process (Tier 2)
One PR per lab, each from its own worktree on its own branch, `curtismu7` only, no AI attribution, no force-push. Tests run on the Air when reachable, else locally (say which). Each PR gets an independent diff review before merge; merge only on the owner's "merge N". The pilot (gateway-suite, privilege-demo, attack-gallery) settles the recipe before the waves start. After merge, the lab's submodule pin in AI-DEMO-Standalone is bumped in a separate PR.

## Waves
| Wave | Labs |
|---|---|
| 0 pilot | gateway-suite, privilege-demo, attack-gallery |
| 1 pack and flip (S) | hostile-a2a, agent-audit-trail, salesforce-privilege, progressive-trust-ladder, personal-agent-demo, cedar-in-privilege, mcp-auth-conformance, jev-lab, privilege-rate-limit, gateway-claims, ciba-approval-sequence, mcp-tools, aggregate-entitlement, agent-identity-academy, agent-privilege-guide-lab, agentcore-pingone-demo, intent-console-lab, mcp-gateway-lab, p1-third-party-exchange, pingcli, pingone-events, privilege-bedrock-assume-role, privilege-google-secrets, privilege-model-armor, privilege-model-fallback, privilege-semantic-cache, privilege-owasp-lab |
| 2 story-heavy (M) | customer-agent, no-tool-no-promise, ai-policies, data-protection, agent-governance, saas-access, mcp-surface, delegation-lab, a2a-lab, jit-lab, intent-purpose-behaviour, pingfederate, pingone, obo-lab, observability, coding-agents, secrets-vault, federated-identity, hostile-mcp, ai-demo-standalone (finish: dashboard scenarios and README) |
| 3 rename-only | agent-mcp-door-demo, intent-par-inspector, stolen-token, ping-gateway-route, pingone-signin, cimd, session, agent-registry-demo |
| 4 pinned, last | hitl-mfa-lab, ai-guard-demo, pf-privilege-obo, poppy-demo, p1az-inspector, worker-demo, privilege-gateway-client (Mock cast only), mcp-resource-server (added vertical) |
| rename (own PRs) | privilege-a2a-anthropic-demo (Meridian Air to AirGuard Airlines; then cluster image, re-record, new release, each gated), and the merged or open pilots gateway-suite, attack-gallery, privilege-demo |
| not in this change | meridian-air, muse, aeroguard-agent-governance, meridian-a2a-hop (each needs its own decision), and the domain-free tool, launcher and protocol labs |

## Verification plan
Per lab: the acceptance checks above with the test output pasted in the PR, plus a browser check of the default page (screenshot read, empty state, a long name). Fleet level: a final sweep listing every lab's default vertical, and the rule 10 text amended in `~/Development/STANDALONE-RULES.md` in the same change set. Nothing is deployed or re-recorded without the owner's go.

## Decisions (owner, 2026-11-30)

Answers to direct questions in the conversation, binding:
1. **Every lab with a business story gets the AirGuard Airlines default,** including the labs this spec had held: observability-run (was Larkspur Air), aeroguard-agent-governance (was AeroGuard Air), p1az-inspector (the Larkspur Air preset) and meridian-a2a-hop (was Meridian Pay; Mock cast only, Real tenant objects and Privilege names unchanged).
2. **mcp-resource-server's default becomes airlines.** Banking and healthcare stay selectable; every consumer that needs banking tools sets `VERTICAL=banking` explicitly.
3. **AI-DEMO2 keeps Super Banking** as its default. Only the standalone labs change.
4. **Who builds:** a GLM 5.3 agent, by sweep or one app at a time, following `docs/CONVERT-A-LAB-TO-FINAL-UI.md` (step 8 is this spec). The coordinating session writes the docs.
5. **Released videos are not re-recorded** as part of this; a lab pinned by a video changes its Mock cast and default only. Re-recording is a separate owner step.

## Remaining work (read-only audit of all 116 labs, 2026-11-30)

52 labs are done, 41 have no business story (nothing to do). The 23 below remain (updated 2026-11-30, after the four leftovers merged). "Done" for the first 50 comes from reading the code, not from opening each page: **check the page when you touch the lab.** Re-read each lab's `origin/main` before you change it; the notes say where the default lives today.

| Group | Lab | What is there today, and what changes |
|---|---|---|
| A | `agent-preferences-lab` | Half done: #32 made airlines the default and the hops use `mcp.airguard.example`, but **the page never says AirGuard Airlines** (0 times on the default page, checked in a browser). Render the story title or brand, with a test that reads the rendered page. Owner question: keep the banking-style tool names (`get_my_accounts` and the others)? |
| A | `privilege-google-secrets-LAB` | Half done: #13 made airlines the default in the data (`server/src/cast.js`, web), but **no page renders the brand**, so a fresh run does not show AirGuard Airlines (criterion 1). Put `{{castBrand}}` in the default page's title or intro, with a test that reads the rendered page. |
| A | `agent-registry-demo-LAB` | server default is VERTICALS[0]='travel' from server/data/verticals.json; no AirGuard anywhere. Add an airlines vertical as the first entry (data-only, stories are {{cast}} data). |
| A | `cimd-LAB` | DEFAULTS.vertical='travel' (customer.js:24); the default story is 'Meridian Journeys'; an 'airline' pack exists (stories/airline.json) as 'Aurelia Airways'. Rebrand the airline pack to AirGuard Airlines, make it the default, keep 'airline' as an alias. |
| A | `intent-par-inspector-LAB` | default is the first entry of server/data/verticals.json = travel, merchant 'Skyline Air'. Rename to AirGuard Airlines as an airlines vertical and make it first. Check scripts/check-forbidden-strings and forbidden-allowlist.json do not reject the new names. |
| A | `ping-gateway-route-LAB` | default VERTICALS[0]='travel' (unbranded). Add/rename an airlines vertical named AirGuard Airlines as first; docs/talk-track.md mentions the travel cast. |
| A | `pingone-signin-LAB` | default travel pack, airline-flavoured but unbranded 'Mock Air' story with Mark Ellison, Dana Okafor, Priya Nair (core/src/seed.js, @travel.example; content-pack.json). Brand it AirGuard Airlines (@airguard.example), airlines vertical first, regenerate the content pack. |
| A | `stolen-token-LAB` | default VERTICALS[0]='travel' (unbranded). Add an airlines vertical named AirGuard Airlines first (a small pack add; there is no old brand to rename). |
| A | `session-LAB` | DEFAULT_VERTICAL='airline' (singular) in server/src/verticals.js:7 and web App.jsx:60, unbranded (Alex Rivera, Miles portal). Brand it AirGuard Airlines, make the id 'airlines' and keep 'airline' as an alias. |
| B | `ciba-hitl-lab` | no packs; single default cast DEFAULTS={brand:'Fabrikam Bank', agentId:'personal-agent', personName:'Alex Person', host:'fabrikam'} (server/src/cast.js:11; diagram label {{castBrand}} application). Make the default cast AirGuard Airlines and keep the story coherent for an airline (a passenger approving an agent action by phone). |
| B | `id-jag-standalone-LAB` | web-only story skin: DEFAULT_VERTICAL='generic' (web/src/story/stories.js:8, StoryPanel.jsx:15); an airlines pack exists but with displayName 'Airline' and generic wording. Make airlines the default with AirGuard Airlines wording; keep the other packs. |
| B | `mfa-admin-mcp-lab` | web-only story skin: DEFAULT_VERTICAL='generic' (web/src/story/stories.js:8, StoryPanel.jsx:85; localStorage key persists a saved choice). An airlines pack exists with generic wording. Make airlines the default with AirGuard Airlines wording; a saved choice keeps working. |
| B | `poppy-verification-LAB` | DEFAULT_VERTICAL='banking' (cast.js:15; packs banking Fabrikam Bank, retail Northwind Retail, travel Contoso Air), web useState('banking') App.jsx:70. Add airlines pack as AirGuard Airlines, default to it, keep the other packs. |
| C | `poppy-demo-LAB` | DEFAULT_VERTICAL='banking' (cast.js:15; web App.jsx:42); packs banking, retail, travel. Released videos show the earlier story: DO NOT re-record or touch video/releases. Real PingFederate needs a CIMD policy keyed on the agent client URL: do not change Real-mode identifiers. The lab's main was rolled back (#72) to 959f8d0: branch from current origin/main and do not re-add re-vendors it dropped. |
| C | `pf-privilege-obo-LAB` | DEFAULT_VERTICAL='finance' (cast.js:30) plus literal 'finance' fallbacks in /api/catalog and /api/cast-check (server/src/index.js:195, :212). A released video (2026-11-25) shows Fabrikam: do not re-record. Real mode uses a PingFederate/Privilege tenant with agent names like fabrikam-payments-agent: Mock cast change only, Real-mode identifiers untouched. |
| C | `worker-demo-LAB` | No pack mechanism: DEFAULTS vertical 'utility' (server/src/customer.js:6), a hard-coded utility / NERC CIP persona copied from the privilege-demo utility pack; repos grid-ops-portal, meter-data-lake. Size L. Mock cast only: add the airlines pack (AirGuard Airlines) as the default; keep the utility pack selectable; Real-mode behaviour and released videos untouched. If a faithful airline story needs a design decision (for example, what the 'compliance evidence' scenarios become), pick the closest airline equivalent (safety and maintenance compliance evidence) and say what you chose in the PR. |
| C | `privilege-gateway-client-LAB` | DEFAULT_VERTICAL='retail' (cast.js:11; verticalFrom falls back to retail). Doors lab-banking-full/limited/blocked are Privilege objects under NAMING-CONVENTION.md: DO NOT rename them. Mock cast change only; a Real run uses banking tools: do not change that. |
| D | `observability-run-LAB` | Branded 'Larkspur Air' throughout (README, CLAUDE.md, the header and document title, health text, the agent line, the shelf entry). Rebrand lab-owned text and data to AirGuard Airlines; its story skin defaults to 'generic' (web/src/story/stories.js): make airlines the default. It edited five vendored agent-run files: never touch a vendored file here. |
| D | `aeroguard-agent-governance-LAB` | Its own carrier 'AeroGuard Air' with host larkspur-air (server/src/cast.js; docs/talk-track.md; web/src/demoCases), id 'airline'. Switch the brand to AirGuard Airlines (host airguard, id airlines, keep 'airline' as an alias). The lab and repo name stay. |
| D | `p1az-inspector-LAB` | One Console preset uses 'Larkspur Air' (web/src/pages/Console.jsx; server/src/mockEngine.js statement titles). Rename that preset to AirGuard Airlines in Mock text only; any live endpoint id, policy id or tenant object the Real path uses stays. |
| D | `meridian-a2a-hop-LAB` | Single fixed story 'Meridian Pay' (payouts; README, talk track, server/src/flow/steps.js, payouts data). Mock cast only: the story becomes an airline A2A hop (a rebooking or refund handed between agents) in the canonical vocabulary. Real tenant objects and the meridian-payouts / meridian-payments Privilege names stay exactly as they are. |
| D | `mcp-resource-server-LAB` | Env-driven default VERTICAL=banking (.env.example, docker-compose.yml). Add an airlines pack (get_itinerary, issue_refund, get_member_profile, request_rebooking, Mock seed data), make it the default, keep banking and healthcare selectable. List every consumer that expects banking tools (for example customer-agent's Real switch to Banking) and what each now sets (VERTICAL=banking); do not edit those repos in this PR. |
| H | `hitl-mfa-lab-LAB` | Retail default (server/src/cast.js; web App.jsx). Waits until hitl PR #94 (Agent run and Story fixes) is merged, because both touch the same files; then the normal pack-and-flip. The story is an agent that refunds passengers (owner 2026-11-30); see `docs/HITL-FINAL-UI-TARGET.md` §4. |

Groups: **A** spec waves 1 and 3; **B** not on the original wave table; **C** pinned by a released video: Mock cast only; **D** released by the owner 2026-11-30; **H** waits for another PR.

**Merged on 2026-11-30:** agent-preferences-lab-LAB #32, agent-mcp-door-demo-LAB #35, intent-console-LAB #13 and privilege-google-secrets-LAB #13 (agent-preferences and privilege-google-secrets are half done, see their rows). Nothing is in flight.

**Running containers (2026-11-30):** rebuilt from merged main: delegation-lab, agent-identity-academy, mcp-tools, aggregate-entitlement, ciba-approval-sequence, privilege-rate-limit, privilege-semantic-cache, privilege-model-fallback, privilege-model-armor, progressive-trust-ladder, p1-third-party-exchange, federated-identity, privilege-google-secrets, intent-console and privilege-demo. **muse** still runs an old image: its container was started by hand with settings its compose file does not carry, so a compose rebuild would lose them. agent-preferences and agent-mcp-door-demo have no container. Rebuilding is the owner's step; an implementing agent never restarts a container. Before any rebuild compare the names of the running container's settings with what compose resolves: aggregate-entitlement lost its `AGG_ENT_GW_*` settings because they came from the shell that started it.

**Also outside the labs:** the Demo Shelf tile `meridian-air-lab` still reads "Meridian Air LAB" (display text only; the id, port and proxy names stay), and `observability-run-lab` reads "Larkspur Air observability run lab". Both change with their labs.
