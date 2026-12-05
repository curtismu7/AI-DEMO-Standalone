# Gateway inventory and naming (decided 2026-11-23)

Scheme: **`mcpgw-<where>-<role><n>`**. Names never contain a PingOne environment name, because the environment behind a gateway changes (`pingid` became `Pingid-privilege` within a week).

- **where**: `cm` = namespace `ping-devops-cmuir`, `ct` = namespace `ping-devops-curtismuir`, `local` = the owner's Mac.
- **role**: `lb` front door, `pool` behind the load balancer and takes traffic, `spare` running but parked, `dev` development or demo gateway outside the pool, `retired` old-tenant gateway scaled to 0.
- Cluster ID in the console for every node of the new tenant: **`ai-demo-cmuir`** (it is the mesh cluster of all 31 apps; it cannot change after registration). Individual nodes are told apart by the names below, not by cluster ID.

Kubernetes labels `ping.demo/gateway`, `ping.demo/where`, `ping.demo/role` and annotation `ping.demo/purpose` are set on each Deployment. List them:
`kubectl get deploy -A -l ping.demo/gateway -o custom-columns='NS:.metadata.namespace,DEPLOY:.metadata.name,NAME:.metadata.labels.ping\.demo/gateway,ROLE:.metadata.labels.ping\.demo/role'`

| Name | Where | Role | What it does | Helm release / deployment | Public host | HAProxy backend today | Image |
|---|---|---|---|---|---|---|---|
| `mcpgw-lb` | ct | lb | HAProxy front door for `mcpgw.ai-demo…`; used by AI-DEMO2 and the labs on that host | `mcpgw-lb` (part of release `agentless-mcpgw`) | `mcpgw.ai-demo.ping-devops.com` | n/a | haproxy 3.2 |
| `mcpgw-cm-pool1` | cm | pool | Takes traffic; primary for AI-DEMO2 and `privilege-gateway-client-LAB` | `agentless-mcpgw-pingid` | `mcpgw-pingid.ai-demo…` | `mcpgw-cm-pool1` | v1.261204 (Helm rev 18) |
| `mcpgw-ct-pool2` | ct | pool | Takes traffic; used by `spiffe-issuer-LAB` | `agentless-mcpgw-pingid` | `mcpgw-pingid3.ai-demo…` | `mcpgw-ct-pool2` | v1.261204 (Helm rev 10) |
| `mcpgw-ct-new1` | ct | pool | Takes traffic; the node behind `mcpgw.ai-demo…` directly. Its Deployment still carries the old label `mcpgw-ct-retired1` / role `retired` (label drift, harmless; fix with the next chart change) | `agentless-mcpgw` / deploy `agentless-mcpgw` (1 replica; the same release also owns `mcpgw-lb` and its ConfigMap) | `mcpgw.ai-demo…` | `mcpgw-ct-new1` | v1.261204 (Helm rev 115) |
| `mcpgw-cm-spare1` | cm | deleted | **Deleted 2026-12-05** (owner: not needed). Was the parked spare on the old tenant `4cb38c18`. Release uninstalled, TLS secret removed; its line stays in the HAProxy config as `disabled` (MAINT, resolution) until the next upgrade of release `agentless-mcpgw` with the overlay from AI-DEMO2 #3742, which drops the peer (and makes `se-gateways.sh` run without gateway 2) | `agentless-mcpgw-pingid2` (uninstalled) | `mcpgw-pingid2.ai-demo…` (gone) | `mcpgw-cm-spare1` (disabled) | was v1.261204 |
| `mcpgw-cm-nyl` | cm | deleted | **Deleted 2026-12-05** (owner: not needed). Was the NYL build on the old tenant `4cb38c18`, outside the pool. Release uninstalled with its home page, ingresses and TLS secret | `agentless-mcpgw2` (uninstalled) | `mcpgw2.ai-demo…` (gone) | none | was v1.261204 |
| `mcpgw-local-dev` | local | dev | **Dropped 2026-11-23.** Local Docker gateway; the hosted shared gateways are used instead. Its node was removed (volumes and backups kept) | compose in `~/Development/pingid-gateway` (found running 2026-12-05, still enrolled to the deleted `ea040334` and logging mesh-controller errors; whole stack (gateway, nginx, hitl-mcp) stopped again the same day) | `pingid-gw.local.ping-devops.com:8723` (redirect removed from the shared OIDC app) | none | digest of v1.261204 (2026-12-05) |
| `mcpgw-ct-retired2` | ct | retired | Old-tenant gateway 3, scaled to 0, enrolment kept | `agentless-mcpgw3` | none | none | v1.261120 |

**New-tenant nodes (`5bfb4e12`): three, `mcpgw-cm-pool1`, `mcpgw-ct-pool2` and `mcpgw-ct-new1`** (all in the HAProxy pool, all v1.261204). `mcpgw-cm-spare1` and `mcpgw-cm-nyl` were deleted 2026-12-05; `mcpgw-local-dev` is stopped. The retired `mcpgw-ct-retired1` of the first version of this table is the same Deployment that now runs as `mcpgw-ct-new1`.

## spare1 and nyl deleted (2026-12-05), and the OpenSearch data loss it caused

Both releases were uninstalled on the owner's instruction. Backups (mode 600): `~/.config/demo-kit/backups/gw-spare1-delete-20261205-080120` and `gw-nyl-delete-20261205-080120` (Helm values, manifest, history and every live object).

**Lesson, never repeat:** release `agentless-mcpgw2` (nyl) also owned the `opensearch` Deployment, Service and 10Gi PVC `opensearch-data` in `ping-devops-cmuir`, the store behind `opensearch-mcp-server` and `opensearch-mcp-noget` (doors `lab-opensearch-hosted`, `pftoken`, `opensearch-hitl`). A live `helm.sh/resource-policy: keep` annotation added just before `helm uninstall` did **not** keep them: Helm reads that policy from the release's stored manifest, not the live object, and `helm uninstall --dry-run` does not show what it will delete. The PVC, its PV (reclaim policy Delete) and so the EBS volume were deleted. To keep an object out of an uninstall, take it out of the release first (a `helm upgrade` that stops rendering it, after adding the keep policy through the chart), or move it to its own release.

**Recovery:** the three objects were recreated the same minute from the backup as plain objects (no Helm owner), with an empty 10Gi PVC; `opensearchproject/opensearch:2` came up as 2.19.6 and `opensearch-mcp-server` reaches it. The `gateway-events` index was recreated empty; pool1's log-tailer posts to it again as traffic arrives. Lost: the earlier `gateway-events` history (log lines shipped by the cmuir gateways) and any other index on that volume. No AWS access was available to look for an EBS snapshot.

## v1.261204 roll (2026-12-05): all five running gateways

Same recipe, image tag only (`helm upgrade --reuse-values --set image.tag=v1.261204`), in the order spare1, nyl, pool2, pool1, new1. Before each apply: server dry-run, rendered diff against the live manifest exactly one image line, server-side dry run as field manager `helm` with no conflict, and every ghcr sidecar readable (200) with the pod's own pull secret. Each node then promoted in both `mcpgw-lb` pods. Backups: `~/.config/demo-kit/backups/gw-mcpgw-<node>-upgrade-20261205-07*`. AI-DEMO2 #3739 raises the two overlay pins and the stopped `ai-demo-ping-mcpgw` compose digest.

| Node | Checked after the upgrade (`scripts/step14_verify.py --host <node host>`) |
|---|---|
| `mcpgw-ct-pool2`, `mcpgw-cm-pool1` | All pass: full door 18 tools, limited door 7, blocked door 403, bad key 401 |
| `mcpgw-ct-new1` | All pass, through a port-forward to its own Service (Host and SNI kept as `mcpgw.ai-demo…`), then again through the shared host |
| `mcpgw-cm-spare1`, `mcpgw-cm-nyl` | Same as the baseline taken just before: keys of `5bfb4e12` refused with 401 (neither node is on that tenant), bad key 401 |

New in this build: about five `Error finding next node {RefKind:BackendCluster|ControllerService …}` lines in the first second after start-up, then none; seen on every node, no effect on the checks. The held (human-in-the-loop) call was not re-tested on this build.

## v1.261203 roll (2026-12-03): all five running gateways

Rolled one node at a time with the recipe below, passing only the changed values. Backups: `~/.config/demo-kit/backups/gw-<node>-*-20261203-*`. `latest` is still not used.

| Node | Checked after the upgrade |
|---|---|
| `mcpgw-ct-pool2` | Door checks, and the held (human-in-the-loop) call: held with 403 `pending_approval`, still 403 on a retry without approval |
| `mcpgw-cm-pool1` | Door checks |
| `mcpgw-ct-new1` | Door checks from inside its pod (full door 18 tools, limited door 7, blocked door 403, bad key 401) |
| `mcpgw-cm-spare1`, `mcpgw-cm-nyl` | Up, and refuse a missing or bad key; no door checks |

**Approve path (2026-12-04), through the shared host:** held 403 `pending_approval` (`ins_3801139f…`), approved by an approver in the console, retry with the approval id 200, second call without it 403. An earlier hold left unanswered expired after 5 minutes and its id was refused. The test script crashed polling the local console (TLS handshake timeout), so the retry and second call were sent by hand with the same call body.

**Console sign-in (2026-12-05):** the owner signed in to the console as `demouser` and it worked. This did not exercise a gateway: `<tenant>.privilege.pingone.com` and `<tenant>.saml.privilege.pingone.com` resolve to Ping's hosted service (`privilege.idaas.pingone.com`), and the logs of pool1, pool2 and new1 show no request for either host since 2026-12-04 20:00 UTC. The gateway still logs `Unsopported reference kind: ControllerService` at start-up for those two apps (first noticed on this build); we have seen no effect, and a SAML sign-in was not tested on its own.

**Settings added the same day** (AI-DEMO2 #3732 for the chart option and the two overlays):

- `meshPort: 8690` on all five, so each Service publishes the mesh port. This stopped the `:8690` timeouts between nodes.
- `gatewayHostname`: each node advertises its in-cluster Service name; new1 had been advertising the public host.
- `hostPathSuffix: -<namespace>` on new1, pool2 and nyl, so two releases on one Kubernetes node no longer write to one log and recordings folder. pool1 and spare1 have no suffix.
- pool1, pool2 and spare1 have no overlay file in AI-DEMO2, so their `meshPort` (and pool2's suffix) exist only in the live Helm values.

**`scripts/se-gateways.sh`** (upgrades new1 and nyl only): the two blockers are cleared, but **`upgrade --apply` has not been run**; treat it as a planned change. AI-DEMO2 #3735 (merged 2026-12-04) fixed the missing pull secret (403 on four sidecar images) and kept nyl's home page; run the script only from a `main` that has it. The same day the `kubectl-patch` ownership record left by the 2026-11-28 hand patch was removed from nyl's Deployment (metadata only, no pod restart; every field it listed was also owned by `helm`), after which a server-side dry run showed no conflict on either gateway. Backup: `~/.config/demo-kit/backups/gw-nyl-managedfields-20261204-154049`. An apply restarts both gateways (strategy Recreate, so each is briefly down) and moves their sidecars to the `ghcr.io/curtismu7/ai-demo2-mcp-*` images, using both `ghcr-pull-secret` and `ghcr-pull-curtismu7` (copied into `ping-devops-curtismuir` on 2026-12-03). Those builds have not been compared with the `cmuir_pingcorp` ones running now.

## Upgrading the gateway image (staged roll, done 2026-11-27 on pool2, pool1, new1 and 2026-11-28 on spare1, nyl: v1.261120 → v1.261127)
Newest tag on `public.ecr.aws/s7q1z8z4/privilege-aigw` was v1.261127; `latest` matched none of the v1.2611xx tags, so **pin the version, never `latest`**. One node at a time, in this order (least traffic first), checking before the next:
1. Backup (mode 600) to `~/.config/demo-kit/backups/gw-<node>-upgrade-<ts>/`: `helm get values -a`, `helm get manifest`, the Deployment yaml (new1 also the `mcpgw-lb-config` ConfigMap). Rollback copies of this roll: `gw-pool2-upgrade-20261127-182332`, `gw-pool1-upgrade-20261127-182830`, `gw-new1-upgrade-20261127-183223`.
2. Values file holding **only** `image.tag` changed from the deployed values. Pin the live `proxyToken` and `replicaCount` when they were set by hand. Never `helm rollback` blindly.
3. `helm upgrade --dry-run=server`, then render and diff against the deployed manifest: it must be one image line.
4. Apply, `kubectl rollout status` (Deployments use strategy Recreate; the PVC `/procyon/ssl` keeps the node identity, so there is no re-enrolment).
5. Test the node's own host directly, before it takes traffic (9 checks per node on 2026-11-27, all passed): health, a keyed call on a door, tool list, a bad key refused with 401, and the like.
6. Promote in HAProxy at once, or the restarted backend stays out for about 10 minutes: `echo "set server gateways/<backend> health up" | nc 127.0.0.1 9999` in each `mcpgw-lb` pod.
Helm revisions made: pool2 → 6, pool1 → 15, new1 (release `agentless-mcpgw`) → 111. New in this image: a `ShadowAIPolicyService ... Unimplemented` log line at start; cosmetic, no effect on traffic. **Re-tested on v1.261127 (2026-11-28):** the held (human-in-the-loop) call passed end to end, see `HITL-TEST-CASE.md`. spare1 (rev 5) and nyl (rev 40) followed on 2026-11-28 with the same recipe; backups `gw-spare1-upgrade-20261128-034156` and `gw-nyl-upgrade-20261128-034156`. spare1 stays in HAProxy maintenance. **Overlay drift fixed:** AI-DEMO2's `gateway1-lb.values.yaml` pins `image.tag: v1.261127` and matches the live release (dry-run diff 0, AI-DEMO2 #3716); raise that tag together with the live release at the next upgrade, or a `helm upgrade` from the overlay would downgrade the node.

### nyl restart trap (2026-11-28): the upgrade took NYL down for about 10 minutes; fixed the same day (Helm rev 42)
`agentless-mcpgw` in `ping-devops-cmuir` (release `agentless-mcpgw2`) has 10 containers, all `imagePullPolicy: Always`, strategy Recreate. A restart re-checks the registry for every sidecar. Four of them, `ghcr.io/curtismu7/ai-demo2-mcp-{grafana,banking-rest,pingone,promptguard}:sha-1c7152bb…`, answered **403 Forbidden** (`mcp-brave` pulled fine); `mcp-openapi-banking` then crash-looped only because it reads its spec from `localhost:8082`, served by banking-rest. The pod stayed 5/10 and the host returned 503.
- **Cause found:** the four packages are **private with no linked repository**; `mcp-brave` is public and linked to `curtismu7/AI-DEMO2`. The pull secret `ghcr-pull-secret` (user `curtismu7`) cannot read unlinked private packages. Why it could before is not known (the previous pod, 4 days old, pulled them).
- **Temporary recovery:** `kubectl patch` of those four sidecars to `imagePullPolicy: IfNotPresent`, so the node reused its cached copies. That hand patch later made `helm upgrade` fail with a server-side-apply conflict (field manager `kubectl-patch`). Not forced: one `kubectl patch` set the four images and `imagePullPolicy: Always` to exactly what Helm renders, then a normal `helm upgrade` realigned the record.
- **What the two pull secrets can read** (status codes only, tested 2026-11-28): `ghcr-pull-secret` (user `curtismu7`, classic token) reads the `ghcr.io/cmuir_pingcorp/ai-demo-mcp-*` copies (200) but gets 403 on the `curtismu7/ai-demo2-mcp-*` ones; `ghcr-pull-curtismu7` (also user `curtismu7`, a different token) reads the `curtismu7` ones (200) but not the `cmuir_pingcorp` ones (404). nyl's pod uses `ghcr-pull-secret` only, which is why four sidecars fail. No new token is needed.
- **Fix (done 2026-11-28, Helm rev 42):** nyl's four sidecars now use the `ghcr.io/cmuir_pingcorp/ai-demo-mcp-{grafana,banking-rest,pingone,promptguard}:sha-1c7152bb…` copies with `imagePullPolicy: Always`, the same as `mcpgw-ct-new1` and pool1. All four were checked readable with `ghcr-pull-secret` at that sha first; the new pod pulled them fresh and is 10/10 (host answers 200 and 401 as before). Rollback copy: `~/.config/demo-kit/backups/gw-nyl-ghcr-fix-20261128-043841`. `mcp-brave` stays on `ghcr.io/curtismu7/ai-demo2-mcp-brave` (public).
- **Rule that stays:** never fix a conflict with `--force-conflicts`; if a hand patch touched a field Helm renders, set it back to Helm's value (or change it through values) and upgrade normally. The two pull tokens live only in the cluster; save them to Bitwarden with `~/.config/demo-kit/bw-save-ghcr-pull.sh`.

## Sign-in client (fixed 2026-11-28: pool1, pool2 and new1 on `1bd04cae`; spare1 still on the old tenant's app)
Every gateway on the new tenant (pool1, pool2, new1) uses the PingOne app **`1bd04cae` "PingOne Privilege"** (the Privilege tenant's own OIDC app), which holds a callback for each active node host (`mcpgw.ai-demo…`, `mcpgw-pingid.ai-demo…`, `mcpgw-pingid3.ai-demo…`, `mcpgw-pingid2.ai-demo…`) and the console's own callback. On 2026-11-27 a read of each release showed new1 (`agentless-mcpgw`, ct) still on `d8fbd995` `mcpgw-oidc`; on 2026-11-28 it was moved to `1bd04cae` (Helm revision 112): same client id and secret as pool1, and the scopes aligned to pool1's `openid profile email` (new1 had asked for `offline_access p1:read:env p1:read:user p1:read:application`, which `1bd04cae` was not checked for). Only the three OIDC lines of the Secret changed (dry-run diff), the pod was recreated, and `mcpgw-ct-new1` was promoted in both `mcpgw-lb` pods. Rollback copy (mode 600): `~/.config/demo-kit/backups/gw-new1-signin-20261128-042813`.
- **Check used** (no browser, no password): read the three values new1 now holds, send PingOne the authorize request with the shared-host `/callback` and those scopes (answer: 302 to the PingOne sign-on page, no error), and call the token endpoint with the client secret and a bogus code (answer: `invalid_grant`, not `invalid_client`). A full browser sign-in through new1 was not run.
- `1bd04cae` has no token-exchange grant; `d8fbd995` has. Nothing on the gateway sign-in needed it (pool1 and pool2 have always used `1bd04cae` on the same host).
- `d8fbd995` `mcpgw-oidc` is now unused (shared-host callback only). Delete it only after a sweep confirms no lab or PGC references it.
- **Before re-enrolling `mcpgw-cm-spare1` (it still carries the old-tenant app `33bb98ce` in its OIDC Secret):** `1bd04cae` already has `https://mcpgw-pingid2.ai-demo…/callback`; point spare1's `agentless-mcpgw-pingid2-oidc-config` Secret at `1bd04cae` with the new tenant's URLs.
- Lesson: never print a parsed Helm values block. `proxyToken` (the node's enrolment token) sits in the same values, and a comparison that prints every differing key prints it whole. Mask by key name, not by guessing which keys are secret.

## HAProxy backend names (done)
The backends carry the node names: `mcpgw-ct-new1`, `mcpgw-cm-pool1`, `mcpgw-cm-spare1` (parked, disabled) and `mcpgw-ct-pool2`, in the live `mcpgw-lb-config` and in AI-DEMO2's `gateway1-lb.values.yaml` (a `--reuse-values` dry run of the overlay against the live release shows 0 differing lines since AI-DEMO2 #3716). The chart builds the OAuth callback's state strip from the configured node names plus `loadBalancer.legacyNodeNames` (the old `gateway-old-1`, `gateway-pingid-1/2/3`), with the generic `gateway-<n>` pattern last, so a login that started under an old tag still completes. Do not hand-edit the live ConfigMap names: change `loadBalancer.peers` in the overlay, render with `helm template`, diff against the live manifest, then apply.

**Hostnames: not done (still a plan).** Add the new node names next to the old ones (`mcpgw-cm-pool1.ai-demo…`, and so on) as extra ingress hosts and certificate names, then move labs over, then retire the old hosts. Helm release names stay as they are unless a gateway is reinstalled anyway.

**PingID:** present in `5bfb4e12` (the earlier "not migrated" note applied to `ea040334`, now deleted). Startup MFA there completes by PingID Mobile push; see the handoff `HANDOFF-2026-11-24-state-after-replay.md`.
