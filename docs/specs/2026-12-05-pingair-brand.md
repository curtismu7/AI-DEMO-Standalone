# PingAir Airlines brand, from one shared file: spec

**Status:** agreed (owner, 2026-12-05, in chat)   **Owner:** curtismu7

## Goal
The family's fictional airline becomes **PingAir Airlines** (short name **PingAir**) in every lab with a business story, replacing AirGuard Airlines (59 labs) and the older names still in ~20 labs. The name lives in one shared file, `shared/brand/airlineBrand.js`, so the next rename is a shared edit plus a re-copy, not a text edit in 80 labs.

## Decisions (owner, 2026-12-05, in chat)
1. **PingAir Airlines** is the full name; **PingAir** is used for most cases. It applies to all labs, including the 59 already on AirGuard Airlines.
2. **Shared brand file first.** Labs copy `shared/brand/` (pinned by `brand.sha256`) and read the name from it.
3. This supersedes the brand name in `docs/specs/2026-11-28-airline-default-fleet.md`. Everything else there still holds: vertical id `airlines`, the canonical cast (emma.hartley, passenger-chat-agent, get_itinerary, issue_refund ...), its out-of-scope list and its 2026-11-30 decisions (groups A to D, Mock cast only for video-pinned labs, AI-DEMO2 keeps Super Banking).

## The brand file (built in this PR)
`AIRLINE = { vertical: 'airlines', name: 'PingAir Airlines', shortName: 'PingAir', host: 'pingair', emailDomain: 'pingair.example', flightPrefix: 'PGA', loyaltyProgram: 'PingAir Miles' }`, frozen; helpers `airlineEmail(local)`, `flightNumber(n)` and `findRetiredNames(text)` (case-sensitive whole words over `RETIRED_AIRLINE_NAMES`: AirGuard Airlines, AirGuard, AeroGuard Air, AeroGuard, Larkspur Air, Meridian Air, Skyline Air, Northwind Air, Contoso Air, Aurelia Airways, Mock Air, Meridian Journeys, SkyMiles and the old hosts found by the sweep). The copied test runs under node --test and Vitest and fails if any of the three copied files was edited. `scripts/fleet-drift.mjs` reports the package (`--package brand` is not needed; it is a default package).

## Acceptance criteria (per lab; each a check)
1. The lab carries `server/src/brand/` (and `web/src/brand/` if its web code needs the name) with the three files byte-identical to `shared/brand/` on `main`; `node scripts/fleet-drift.mjs --lab <lab> --json` shows `brand` CURRENT; the lab's test output shows `airlineBrand.test.mjs` ran and passed.
2. No literal airline name in lab code: `git grep -n -I -E "PingAir|AirGuard|AeroGuard|Larkspur" -- server/src web/src ':!**/brand/**'` prints nothing (tests may name the brand only through `AIRLINE`).
3. A fresh Mock run with no config shows **PingAir Airlines** on the default page: a test that reads the rendered page, plus a browser screenshot through `https://local.ping-devops.com:8443/<lab>/`.
4. The lab's retired-names test runs `findRetiredNames()` over the rendered airline run (catalog, answers, traces, story text, generated files) and gets `[]`. Display titles that carry an old brand change with it ("AeroGuard Agent Governance" -> "PingAir Agent Governance"); ids, repo and path names do not.
5. Generated files (`content-pack.json`, `mockTable.json`, talk track) are regenerated, not hand-edited; the lab's drift tests pass.
6. Hosts and emails are `pingair` / `@pingair.example`; flight ids use `flightNumber()`; the miles account reads `${AIRLINE.loyaltyProgram} account` (was "SkyMiles account").
7. The other packs (finance, health, retail) still render their own brand; the lab's own tests pass; Real mode is untouched.
8. README, CLAUDE.md and `customer.config.example.json` name PingAir Airlines.

## Unhappy paths (each needs a check)
- A colleague's own `customer.config.json` that sets `cast.brand` to "AirGuard Airlines" keeps winning (it is their override); the README says how to drop it. Test: a config override still renders.
- An unknown vertical id falls back to `airlines` and shows PingAir Airlines, no crash.
- A lab copy edited by hand: the copied test's pin check fails in the lab, and fleet-drift reports `airlineBrand.js` `DIVERGED`.
- A lab left on an older copy after a later rename: fleet-drift reports `BEHIND`.
- A long name: the header and cards wrap, not clip, with the full name at 375px (browser check).
- A story names a tool the pack does not define: the lab's undefined-token test fails.

## Out of scope / protected
- Names that are not brand text: repo, folder, image, container and lab-proxy path names (`airguard-LAB`, `/airguard/`, `aeroguard-agent-governance-LAB`), the shelf ids and ports. Renaming any of them is a separate owner decision. **Update 2026-12-07:** the owner renamed two of them: `aeroguard-agent-governance-LAB` is now `pingair-agent-governance-LAB` (`/pingair-agent-governance/`) and `airguard-LAB` is now `pingair-airline-LAB` (`/pingair-airline/`, was `/meridian-air/`); see `docs/specs/2026-12-07-pingair-lab-rename.md`. Every other lab name stays.
- Privilege objects and everything under `AI-DEMO2/privilege/NAMING-CONVENTION.md`; PingOne tenant objects; protocol names and scopes.
- Released videos (no re-recording), SE cluster images, the muse hosted Secret `MUSE_CONNECTOR_AIRLINE`, Learning Hub packs (rebuilt after the labs merge), AI-DEMO2.
- muse flight ids `SH101..` stay (AI-DEMO2 gateway data is keyed by them).

## Answered (owner, 2026-12-05)
1. Flight prefix **`PGA`**.
2. The canonical `castMoney` becomes **"PingAir Miles account"** (`AIRLINE.loyaltyProgram`); "SkyMiles" is a real airline's programme and is now a retired name.
3. Lab and repo names (`airguard-LAB`, `aeroguard-agent-governance-LAB`) stay; renaming them is a separate owner decision, not part of this change. (2026-12-07: both were renamed, to `pingair-airline-LAB` and `pingair-agent-governance-LAB`, by spec 2026-12-07-pingair-lab-rename; the lowercase old names remain allowed by `findRetiredNames`.)

## Rollout (Tier 2: one PR per lab, own worktree, `curtismu7`, no AI attribution, independent review, merge on the owner's "merge N")
| Step | Labs |
|---|---|
| 0 | This PR: the shared package, its tests, the drift entry, this spec. |
| 1 pilot | aeroguard-agent-governance (own carrier, group D), privilege-rate-limit (cast.js pack), gateway-suite (story-heavy). Settles the recipe. |
| 2 swap | The other labs that say AirGuard Airlines today: 58 on the 2026-12-05 sweep, in four batches, built by the building agent from [HANDOFF-2026-12-05-pingair-swap.md](../HANDOFF-2026-12-05-pingair-swap.md) (owner 2026-12-05; airguard-LAB, muse-LAB and privilege-a2a-anthropic-demo-LAB last, lab text only). |
| 3 leftovers | The rows still open in the 2026-11-28 spec's "Remaining work" table, with its group rules (C: Mock cast only; D: lab-owned text only; H: after its blocking PR). |
| 4 outside the labs | Demo Shelf tile names, `~/Development/STANDALONE-RULES.md` rule 10, the UI-STANDARD-STATUS rows, the Learning Hub packs. Then the submodule pin bump PR. |

Sweep (which labs say what, on each lab's `origin/main`): `git -C standalone/<lab> grep -c -i -E "pingair|airguard" origin/main -- .`

## Per-lab recipe (for the building agent)
1. Read this spec and the 2026-11-28 spec's recipe notes. Branch from the lab's current `origin/main` in its own worktree.
2. Copy the three files of `shared/brand/` unchanged into `server/src/brand/` (and `web/src/brand/`); name the shared commit in the PR. Make the lab's test command collect `airlineBrand.test.mjs`.
3. Replace every literal brand, host, email domain and flight prefix in `server/src` and `web/src` with the `AIRLINE` values (script with an explicit name map; Python or perl, not `sed -i`).
4. Point the retired-names test at `findRetiredNames()`; add one if the lab has none.
5. Regenerate the generated files; update README, CLAUDE.md, `customer.config.example.json`.
6. Run the lab's tests (on the Air with `air-test`, else locally, and say which), open the default page through the lab proxy, read the screenshot, paste criteria 1 to 8 with evidence in the PR.
7. Update the lab's row in `~/Development/UI-STANDARD-STATUS.md`.

## Verification plan
This PR: `node --test shared/brand/airlineBrand.test.mjs scripts/fleet-drift.test.mjs` and the repo's CI. Per lab: criteria 1 to 8 with output pasted in the PR, plus the browser check. Fleet: `node scripts/fleet-drift.mjs --json --package brand` lists every story lab CURRENT, and the sweep finds no AirGuard brand text. Nothing is deployed, rebuilt or re-recorded without the owner's go.
