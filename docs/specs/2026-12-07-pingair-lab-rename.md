# Rename the two airline-named labs to PingAir spec

**Status:** agreed (owner 2026-12-07: all four steps)   **Owner:** Curtis (asked 2026-12-07: "change the names"; names chosen in chat)

## Goal
Two labs still carry retired airline names in their repo, folder, container and proxy path, though their pages already say PingAir. The owner reversed the 2026-12-05 "names stay" decision for these two:

| Today | New |
|---|---|
| repo `aeroguard-agent-governance-lab`, folder `standalone/aeroguard-agent-governance-LAB`, path `/aeroguard-agent-governance/`, compose `aeroguard-agent-governance-lab`, shelf id `aeroguard-agent-governance-lab`, port 7814 | `pingair-agent-governance-LAB`, `standalone/pingair-agent-governance-LAB`, `/pingair-agent-governance/`, `pingair-agent-governance-lab`, `pingair-agent-governance-lab`, 7814 (unchanged) |
| repo `airguard-LAB` (GitHub still redirects `meridian-air-LAB`), folder `standalone/airguard-LAB`, path `/meridian-air/`, compose `airguard-lab`, shelf id `meridian-air-lab` (local override), port 7832 | `pingair-airline-LAB`, `standalone/pingair-airline-LAB`, `/pingair-airline/`, `pingair-airline-lab`, `pingair-airline-lab`, 7832 (unchanged) |

## Order (each step is its own PR; nothing goes live without the owner's go)
1. **GitHub repo rename** (`gh repo rename`). GitHub redirects the old names, so clones, the meta `.gitmodules` URLs and links keep working before step 2 lands.
2. **Each lab's own names** (one PR per lab): compose project `name:`, LAB_ID / SELF_PREFIX / VerifyMark id, the shelf-path map, README repo link and run commands, tests that pin the path. The old proxy path keeps working (step 3), so the order between labs does not matter.
3. **Meta (one PR)**: `.gitmodules` (section name, path, url), `git mv` of both submodule folders, the pins moved to step 2's merges, `shared/lab-proxy/nginx.conf` (new routes plus a 301 from `/aeroguard-agent-governance/` and `/meridian-air/` to the new paths, so every link in other labs, videos and docs keeps working), `scripts/chat-agent-enforced.txt`, the demo-shelf entries (id, name, repo, composeFile; shelf PR in the demo-shelf lab), `docs/ports.md`. The decision in `docs/specs/2026-12-05-pingair-brand.md` (Out of scope, criterion 3) and `docs/HANDOFF-2026-12-05-pingair-swap.md` changes to "these two labs were renamed 2026-12-07; other lab names stay".
4. **Local runtime, only on the owner's go**: `docker compose down` in each old project (its own folder; never by port), clone or move to the new folder names, `up -d --build` under the new project, `shared/lab-proxy/reload.sh` after main fast-forwards, fix the shelf local override (`.data/demos.local.json` id `meridian-air-lab`).

## Acceptance criteria
1. `gh repo view curtismu7/pingair-agent-governance-LAB` and `.../pingair-airline-LAB` resolve; the old names (and `meridian-air-LAB`) still redirect.
2. `git grep -i -E 'aeroguard-agent-governance|airguard-lab|meridian-air'` in each renamed lab finds only history notes (change logs, dated records).
3. In meta, `.gitmodules`, nginx, the shelf entries and the enforced list name only the new folders and paths; `git submodule status` shows both at the merged lab commits; every meta CI check passes.
4. After step 4: `https://local.ping-devops.com:8443/pingair-agent-governance/` and `/pingair-airline/` load the labs; the old paths answer 301 to the new ones; the shelf tiles Start, Stop, Details and Repo work (SHELF-START-SWEEP.md row).
5. Each lab's tests and CI pass on the renamed head.

## Unhappy paths
- **A link to an old path** (other labs' handoff maps, videos, docs, bookmarks): the 301 keeps it working; the redirect stays.
- **GitHub redirect lost** (a new repo later takes an old name): the meta URLs are already updated in step 3, so only stale outside links break.
- **Kimi's open `feat/pingair-brand` PRs** in 18 labs: this change edits none of those labs. The copied `airlineBrand.js` comment and test still list the old lowercase names as names that are not brand text; that stays true, so the shared brand file and its 27+ lab copies are left alone.
- **Shelf local override keyed by the old id**: an orphaned override would hide the tile; step 4 updates it, and the shelf restart check catches it.
- **Containers left running under the old project**: port 7814 or 7832 clashes. Step 4 brings the old project down first and checks `docker compose ls`.
- **`meridian-air-LAB` folder**: it also holds an untracked video script; it is not moved or deleted, only no longer used to build.

## Out of scope
Other lab names; historical docs, handoffs and dated specs (they record what was true); AI-DEMO2; the shared brand file and its lab copies; image tags already pushed; ports.

## Verification plan
Tests and CI per lab; meta CI; browser check of both labs through the proxy and the 301s (Mock only); shelf sweep row; UI-STANDARD-STATUS.md rows. Independent review of the meta diff before merge (Tier 2).
