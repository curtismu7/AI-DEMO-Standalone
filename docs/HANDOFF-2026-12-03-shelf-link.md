# Handoff: put the Shelf link back in every lab header (2026-12-03)

Written for: the building agent (Kimi Pro, or GLM) that works alone, one lab at a time, and cannot ask the author questions. The coordinating session wrote this page and the shared fix; it does not build these lab changes. **Owner:** curtismu7.

**What this is.** The owner reported that the Shelf link (the way back to the Demo Shelf) is missing from the top menu of many standalone labs. Cause: the shared TopMenu shows Shelf only when the lab passes `shelfUrl` or renders its own `<ShelfLink/>`, and nothing checked that a lab does. Final-UI conversions dropped it (privilege-semantic-cache-LAB #13), and some labs never had it. The shared fix is meta PR **#888**: TopMenu gains an opt-in `shelf` prop that asks the lab's `GET /api/shelf`, a checker `scripts/check-shelf-link.mjs`, and a Shelf item in `docs/CONVERT-A-LAB-TO-FINAL-UI.md` step 3. This page lists the labs to fix and how.

**Tier.** Tier 1 (labs, nothing deployed). The owner rebuilds running containers through the Demo Shelf tile; never restart, rebuild or stop a container yourself.

## 0. Rules (repeat them to any subagent you start)

1. **Wait for #888 to merge** before any lab in group A. Group B and group C do not need it.
2. **Worktrees only.** Every edit, test and scratch file goes in a new worktree on its own branch, based on the lab's `origin/main`. Never edit the shared checkouts. Stage files by name, never `git add -A`.
3. **GitHub account `curtismu7` only.** **No AI attribution anywhere**: no "Generated with ..." line and no `Co-Authored-By` trailer in a commit, PR body, comment or file.
4. **One lab, one branch, one PR.** Open the PR and stop. **Never merge** unless the owner says "merge" for that PR.
5. **Never edit a vendored copy.** Copy it from `shared/` on the meta repo's `main` and regenerate the lab's pin file the way its header says.
6. After each lab's PR, update that lab's row note in `~/Development/UI-STANDARD-STATUS.md` (loose file, edit directly, never delete another agent's note): `Shelf link: PR #<n>`.
7. Docker is OrbStack. Heavy test runs go to the MacBook Air with `air-test`; fall back to local only when it exits 3, and say so.

## 1. What a lab needs (all three)

Check any lab with `node scripts/check-shelf-link.mjs --root <labs root> --app <lab>` from a meta checkout. It prints `OK`, or `MISSING <lab>: <what>`. It reads files on disk, so run it against your lab worktree (`--root` = the folder that holds the worktree; `--app` = the folder name).

- **link:** the header shows Shelf. How depends on the lab's vendored TopMenu (group A or B below).
- **route:** the server answers `GET /api/shelf`. Copy `shared/shelf-link-server/shelfLink.js` to `server/src/shelfLink.js`, then mount it on the lab's API router, the way hitl-mfa-lab-LAB does (`server/src/app.js`): `import { mountShelfRoute } from './shelfLink.js';` and `mountShelfRoute(api, { env });`. Add a server test that `GET /api/shelf` returns `{ shelfUrl }` from `SHELF_URL` and `null` when unset.
- **compose:** the compose file's `environment:` has `SHELF_URL: ${SHELF_URL:-https://local.ping-devops.com:8443/demo-shelf}`. A container cannot read `~/Development/.env`.

## 2. The labs (scan of each lab's merged main, 2026-12-03)

**Group A: final-UI TopMenu (has the phone menu).** After #888 merges, re-vendor `web/src/top-menu/TopMenu.jsx` from shared `main` (`cmp` must be equal, regenerate `top-menu.sha256`), then pass `shelf` to `<TopMenu>`. If the lab's tests assert headers or `credentials` on every request, pass them: `shelf={{ headers: () => ({ "X-Workspace-Id": workspaceId() }), credentials: "same-origin" }}`. Do not also add a `<ShelfLink/>` child.

| Lab | Missing |
|---|---|
| a2a-lab-LAB | link (it has `components/ShelfLink.jsx` but never renders it) |
| agent-preferences-lab | link |
| cedar-in-privilege-LAB | compose only: no re-vendor, no `shelf` |
| ciba-approval-sequence-LAB | link, route |
| personal-agents-LAB | link, route, compose |
| privilege-bedrock-assume-role-LAB | link, route, compose |
| privilege-semantic-cache-LAB | link, route, compose |
| q4-targets-LAB | link, route, compose |
| workload-identity-LAB | link, route, compose |

**Group B: older TopMenu (no phone menu).** Do not re-vendor TopMenu here: that is the final-UI conversion's job, and its step 3 now covers the Shelf link. Render the lab's own `<ShelfLink />` (copy `shared/shelf-link/ShelfLink.jsx` to `web/src/components/ShelfLink.jsx` if it is not there) as a child of `<TopMenu>`; pass `headers` to it when the lab's tests require them on every request.

| Lab | Missing |
|---|---|
| ai-demo-standalone-LAB | link (its header is `web/src/shell/ShellBar.jsx`) |
| cedar-act-sub-LAB | compose only |
| mcp-scanner-lab-LAB | link, route, compose |
| pf-agent-client-sync-lab | link, route, compose |
| pf-array-claims-LAB | compose only |
| pf-privilege-obo-LAB | link, route, compose |
| pingone-events-LAB | link |
| privilege-google-secrets-LAB | link |
| privilege-model-armor-LAB | link, route, compose |
| privilege-model-fallback-LAB | link, route, compose |
| privilege-rate-limit-LAB | link, route, compose |
| trusted-issuers-LAB | link, route, compose |
| wimse-lab-LAB | link, route, compose |
| workload-cert-lab-LAB | link, route, compose |

**Group C: owner decisions (2026-12-03).** Older TopMenu, so the group B rules apply as well.

| Lab | What to do |
|---|---|
| pingone-LAB | Rename the lab's own in-app "Shelf" (its `#/` home view) to **"Catalog"** everywhere a visitor reads it: the nav link in `web/src/App.jsx` and the breadcrumbs in `web/src/views/Playground.jsx` and `web/src/views/RunView.jsx` (grep the lab for other visible "Shelf" text, its tests, e2e and take). Internal ids (`view: 'shelf'`) may stay. Then add the header `<ShelfLink/>` as in group B, passing the lab's `x-lab-workspace` header (its tests require it on every request). |
| demo-map-LAB | Its `SHELF_URL` is the shelf its Real mode reads (server side, loopback). Leave it alone. The header link gets its own variable **`SHELF_LINK_URL`**: in `server/src/app.js` mount the route with `mountShelfRoute(api, { env: { ...env, SHELF_URL: env.SHELF_LINK_URL }, settingsOpts })` (do not edit the vendored `shelfLink.js`), and add `SHELF_LINK_URL: ${SHELF_LINK_URL:-https://local.ping-devops.com:8443/demo-shelf}` to the compose file. Add a server test that `/api/shelf` returns `SHELF_LINK_URL`, not `SHELF_URL`. |

Re-run the checker before you start: a lab may have changed since this scan.

## 3. Check each lab (paste in the PR body)

1. `check-shelf-link.mjs --app <lab>` prints `OK`.
2. The lab's tests: counts before and after; no new failures. Tests that count Shelf links (`getByRole('link', { name: 'Shelf' })`) must still find exactly one.
3. The browser, through the lab-proxy (`https://local.ping-devops.com:8443/<lab>/`) on your own Mock server, not the owner's running container: at 1600px Shelf shows in the bar; group A at 1000px shows it as an icon and at 375px inside the menu (☰). Clicking it opens the Demo Shelf in a new tab. Read the screenshots yourself; if you cannot view images, write "visual check NOT DONE".

## 4. Traps

- **A grep for `ShelfLink` lies.** Every vendored TopMenu mentions `<ShelfLink/>` in a comment. Use the checker, which skips comments, tests and vendored copies.
- **An automatic request was tried and dropped** (review of #888): labs assert their headers on every request (pingfederate, ai-guard-demo, saas-access, idjag-runner, agent-audit-trail) and exactly one Shelf link (p1az-inspector, the `verify-mark-header` tests). That is why `shelf` is opt-in and takes `headers`.
- **`/api/shelf` and the lab cookie.** Behind the lab-proxy a relative `/api/shelf` reaches the lab through the `lab` cookie; open the lab's own URL first in a fresh browser context, or the request goes to the last lab you opened. `shelf` sends cookies by default (`credentials: "same-origin"`, changed after #888 shipped with `"omit"`); a `<ShelfLink/>` child still omits them, so pass `shelf` in final-UI labs.
- **The phone-menu Shelf button is square** while its neighbours are rounded. That is the shared TopMenu (pre-existing); do not restyle it in a lab.

## 5. Kickoff prompt (the owner pastes one)

```
You are fixing the missing Shelf link in the Ping demo labs, one lab at a time.
Read docs/HANDOFF-2026-12-03-shelf-link.md in curtismu7/AI-DEMO-Standalone first (on main once meta PR #888 merges; until then on branch fix/topmenu-shelf-fallback), then the Shelf item in step 3 of docs/CONVERT-A-LAB-TO-FINAL-UI.md.
Labs: <one lab | groups B and C | all of groups A, B and C>. Group A waits until #888 is merged. Group C follows the owner's decisions in its table.
Worktrees only, curtismu7 only, no AI attribution, never edit a vendored copy, Mock only, one PR per lab, never merge.
Report per lab: PR number, the checker line, test counts, what you saw in the browser, every BLOCKED question.
```
