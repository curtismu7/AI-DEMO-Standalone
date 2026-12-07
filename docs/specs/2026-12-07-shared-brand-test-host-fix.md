# Shared brand test: portable proxy fixture (2026-12-07)

**What for whom.** Keep the copied brand test runnable in every standalone lab, including labs whose existing forbidden-identifier check rejects the family's real local proxy hostname. This unblocks the text-only PingAir reference in meridian-a2a-hop-LAB #46 without editing either vendored copy or weakening that lab's CI.

**Change.** In `findRetiredNames`' lower-case proxy-path fixture, replace the real lab-proxy hostname with `lab-proxy.example`. Retain the `/airguard/` path that proves lower-case proxy paths are ignored. Re-pin `brand.sha256`; leave `airlineBrand.js` untouched.

**Acceptance criteria.** The `node --test shared/brand/airlineBrand.test.mjs` run is 8/8 green. The two edited files match the hashes in `brand.sha256`; `airlineBrand.js` is byte-identical. A scan of `shared/brand/*.mjs` finds no lab's forbidden local hostname. The next re-vendor into meridian-a2a-hop-LAB passes its existing forbidden-strings, test, e2e, and gitleaks jobs.

**Unhappy paths.** Hash mismatch fails the copied self-pinning test; replace the pin with the newly computed SHA-256, never bypass it. If the fixture claims a retired name is found, do not re-copy. Do not add a CI exclusion or edit either downstream copied test.

**Out of scope.** Brand values, retired-name rules, application behavior, local proxy configuration, container or tenant changes, generated content, and fleet re-vendors beyond the blocked meridian PR are unchanged. The pinned shared commit remains the source of all three copied files.

**Success evidence.** Focused shared tests plus an independent review of the exact two-file diff in a draft PR. Re-vendor is permitted from the reviewed pushed PR head only after clean shared CI; the source PR itself waits for owner review.
