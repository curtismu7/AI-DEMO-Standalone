# Muse submodule pin spec

**Status:** draft  **Owner:** curtismu7

## Goal

Update the standalone family's Muse submodule to its already merged `muse-LAB` `main` commit `4949cf32b232e3b0abf1825096821d0c68035d26` and deploy exactly that revision locally. The application change is [muse-LAB #39](https://github.com/curtismu7/muse-LAB/pull/39): self-contained Real setup documentation with consistency tests. Do not change application code, other demos, or tenant configuration.

## Acceptance criteria (runnable checks)

1. The parent PR changes only the `standalone/muse-LAB` submodule pin plus this spec; its gitlink resolves to `4949cf32b232e3b0abf1825096821d0c68035d26`.
2. Muse CI on that exact commit reports success for the application and image workflows; the local Air test suite and build exit zero.
3. A reviewer receives and reviews the actual parent PR diff, with no blocking finding.
4. The local deployment serves the new git tag `4949cf3`; `GET /api/health` returns `demo-health/1` and `GET /api/info` still reports `source: "real"` and `realAvailable: true`.
5. The existing manual container settings (loopback-only port 5100, `lab-proxy_default`, CA bind, restart policy and environment) are preserved, with the previous image retained for rollback.
6. A real browser checks Muse through `https://local.ping-devops.com:8443/muse/` and the shelf's safe Details, Repo and Copy controls. Record lifecycle controls not exercised in the sweep rather than claiming them.

## Unhappy paths

- Build or health failure: retain/restore the previous container image; do not call a real gateway or tenant to troubleshoot.
- Regressed Real configuration: stop the deployment claim, restore the previous container configuration, and report the exact before/after values.
- Wrong parent base or unrelated diff: reset the isolated branch to a current clean base and reject the PR, never include shared-checkout changes.
- Shelf at its running cap: do not Start or Stop other demos. Use only the approved Muse lifecycle action or record it as not run.
- Application UI failure: capture the page and error text, restore the prior image if required, and do not claim browser verification.

## Out of scope

New Muse app fixes, shared UI/component rewrites, AI-DEMO2 updates, hosted/Kubernetes deployment, PingOne or gateway changes, Real sign-in/booking runs, credential creation/rotation, and all unrelated submodules or worktrees.

## Protected / must not break

Auth, tokens, Real settings, secrets, the CA mount, existing port and proxy routing, loopback-only publication, and the Muse app's offline netguard contract.

## Verification plan

- Review the actual git and PR diff; an independent reviewer checks the pinned commit and deployment plan.
- Run the existing Air tests/build, check GitHub CI, inspect mode/health before and after, and compare saved settings without printing secret values.
- Rebuild only Muse from its pinned isolated checkout, preserving the exact existing environment in a mode-600 file outside the repo and tagging the prior image before replacement.
- Verify the actual proxy page in Chromium and the permitted shelf controls; do not present docs-only deployment as a Real workflow test.
- Owner approval in this conversation is the deploy gate.
