# Airline default across the labs: spec

**Status:** agreed (owner, 2026-11-28, in chat)   **Owner:** curtismu7

## Goal
Make "Meridian Air", a fictional airline, the default business story in every lab that has one, so the family tells one consistent story (the A2A lab did this in PR #81). Protocol, token, diagram, tool and launcher labs have no business story and are left alone.

## Decisions (owner, 2026-11-28)
1. **Add a fourth vertical pack: airlines.** STANDALONE-RULES rule 10 ("3 vertical packs") is amended to "vertical packs (finance, health, retail, airlines)". The three existing packs stay.
2. **One airline name everywhere: Meridian Air.** "AeroGuard" was considered and dropped. Skyline Air, Northwind Air, Meridian Journeys, Contoso Air and Tessera Travel are renamed to Meridian Air (rename-only wave). The A2A lab, meridian-air-LAB, muse and Appfire's Larkspur Air are not touched.
3. **Vertical id `airlines`, host `meridianair`** (no hyphen: matches `@meridianair.example` and the other packs' hosts). A lab that already uses `airline` keeps it as an alias.
4. **Scope: all feasible labs.** Order: pilot, then waves (see the table); labs pinned by a released video, a tenant object or a protocol scope go last and may stop for a decision.

## Canonical vocabulary (so 60 labs read as one airline)
Start from the full pack in `meridian-air-LAB/server/src/cast.js` (`airlines`): castBrand Meridian Air, castHost `meridianair`, castUser emma.hartley, castUser2 noah.reyes, castOwner2 grace.okafor, castAgent passenger-chat-agent, castAgent2 rebooking-specialist, castAgent3 rogue-travel-bot, castAdmin priya.nair, castMoney "SkyMiles account", castReadTool get_itinerary, castWriteTool issue_refund, castSensitiveTool get_member_profile, castA2aTool request_rebooking, castAsset booking, castAction refund, castGroup gold-tier.
For access-review labs use the A2A lab's world (`privilege-a2a-anthropic-demo-LAB/src/mcp-server/data.ts`): people Dana Olsen, Alice Chen, Bob Reyes and the others, `@meridianair.example`; resources passenger-records-db, fare-payments-api, flight-manifest-exports, ops-deploy-pipeline; roles passenger-db-admin, passenger-db-reader, manifest-reader, pipeline-admin. Tokens a lab needs beyond these: choose airline nouns in the same style (crew-scheduling API, loyalty API, PSS gateway, check-in kiosk, disruption incident) and add them to the lab's pack, never hard-code.
Every host is `.example` or `.invalid`. No real airline, person, tenant or account.

## Acceptance criteria (each a check, per lab)
1. `DEFAULT_VERTICAL` (server) and the web default (`useState`/`DEFAULT_PACK`) are `airlines`; a fresh run with no config shows Meridian Air.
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

## Out of scope / protected
- Privilege objects (doors, keys, policies) and anything named by the naming convention: no renames. `privilege-gateway-client`'s `lab-banking-*` doors and `meridian-a2a-hop`'s `meridian-payouts`/`meridian-payments` stay; those labs get a Mock-cast change only, or none.
- Protocol names and real scopes (`accounts:read`, `act.sub`, `NonHumanIdentity`) stay. A story must never name a scope the real token does not carry.
- Real-mode backends outside the repos (the shared banking MCP), the SE cluster deploys, released videos (re-recording is a separate step), Learning Hub packs (rebuilt after the lab merges).
- meridian-a2a-hop stays Meridian Pay. mcp-resource-server gets airline as an added vertical; its banking default stays unless the owner says otherwise.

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
| never | meridian-a2a-hop, meridian-air, muse, appfire-agent-governance, privilege-a2a-anthropic-demo, and the domain-free tool, launcher and protocol labs |

## Verification plan
Per lab: the acceptance checks above with the test output pasted in the PR, plus a browser check of the default page (screenshot read, empty state, a long name). Fleet level: a final sweep listing every lab's default vertical, and the rule 10 text amended in `~/Development/STANDALONE-RULES.md` in the same change set. Nothing is deployed or re-recorded without the owner's go.
