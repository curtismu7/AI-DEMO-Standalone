# GraphQL field access integration and release — shipping spec

## What and for whom
Wire the public GraphQL field access demo into AI-DEMO-Standalone for colleagues: a shared `/graphql-field-access/` proxy route, an initial lab submodule at the first safe lab `main`, and the minor shelf release announcing D158 on port 7853.

## Acceptance criteria
- Cookie and Referer maps include the short Docker service alias and the exact named Host the lab accepts. Bare and trailing-slash entry routes plus nested routes preserve browser Origin information.
- `check-config.sh` and nginx syntax validation pass; a temporary isolated proxy proves `/graphql-field-access/`, its API and writes without modifying shared containers.
- Add `.gitmodules` and the owner-requested initial submodule at the first lab `main` containing the public identifier and proxy fixes.
- Bump VERSION to 3.40, prepend one New labs release entry and replace the UPDATES banner.
- Exact-head repository CI and independent diff review pass before the PR is ready. Never merge or deploy.
- The companion demo-shelf registration must merge before this release is published; the announcement does not supply a shelf card or a submodule itself.

## Unhappy paths
- Until the lab PR is merged, the first pin is `BLOCKED: owner`; do not point the submodule at an unmerged branch or the older unsafe commit. Separately merged #1294 supplied that incompatible initial pin before this routing/release PR; this PR does not change `.gitmodules`, the pointer or its prerequisite note. A later owner-approved repin must use the first safe lab `main`.
- If the lab's owner-secret CI job is unavailable, keep its PR blocked and report it; never define or reveal the secret list.
- No live Real, tenant calls, credential generation, shelf rebuild, shared proxy/container change or hosted deployment.

## Out of scope
No changes to other lab pins, standard kits, behavior or unrelated documentation. The lab's existing Details layout limitation is not fixed in this integration PR.
