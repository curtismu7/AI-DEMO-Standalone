# Stacked Console transcript allowance spec

**Status:** isolated candidate browser geometry passed; review, merge and deployed production acceptance pending  **Owner:** curtismu7

## Goal
Keep a usable Conversation row in a stacked Console when a run's approval surface is tall, while leaving the composer and approval controls reachable. This repairs the production measurement found after earlier turns followed by an elicitation form.

## Failing reproduction
On the exact mcp-elicitation-LAB merge `1279e6b2` at 375×812, after two completed turns and a third form elicitation, bounded Chat is 320px, its approval dock is 260.734375px and `.agentcol__body` is 31.078125px: below the 76px transcript allowance of `stackedContentHeight`. The form is not itself clipped.

## Acceptance criteria
1. At stacked widths, `.agentcol__scroll` (the actual Conversation) has at least 76px of content, excluding its padding; Conversation scrolls its reported turns rather than collapsing behind the approval surface.
2. Chat retains its measured 200–320px outer cap. The dock scrolls its naturally sized contents, tall approval/panel content retains at least 44px rather than flex-shrinking to a slit, and ordinary scrolling reaches its interactive controls, composer and Send without horizontal overflow. A new-reply indicator overlays neither composer nor Send.
3. A focused regression fails on unmodified canonical CSS/sizing and passes with the stacked transcript allocation; the exact built rule and full 96px border-box accounting are then measured in Chromium, including body/scroll containment inside the dock and the short-dock 200px-floor calculation.
4. Affected canonical suites and build, independent exact-diff review, canonical CI, then a separate byte-pinned lab re-vendor and its CI all pass. The deployed exact merged lab repeats desktop/phone, light/dark positive and negative matrices at 1600×1000 and 375×812.

## Unhappy paths
- Tall form after earlier completed turns is the minimum-allowance case, not only an initial short run.
- Reading an older turn while a reply arrives keeps the new-reply action outside composer controls.
- Short content retains the 200px floor; oversize content keeps the 320px cap and internal scrolling.
- Desktop and details layouts must not inherit this stacked rule.

## Out of scope
No run lifecycle, approval identity, preset timing, cursor, polling, restoration, diagram, markup, prompt or API change. No hosted deployment, tenant/gateway, credentials or submodule pin.

## Protected / must not break
Desktop Chat 300/340px floors, stacked Chat 200–320px with 76px allowance, independent 44px collapsed panels, diagrams 120–720px, run-derived approval evidence and all existing run/Reset behavior.

## Verification plan
Prove the focused CSS contract red then green. Run the canonical agent mock tests/build and browser acceptance on a byte-pinned lab build. Obtain skeptical exact-diff approval before publication. Deploy only the exact merged lab commit through local OrbStack/lab-proxy after canonical and lab gates and CI have passed.
