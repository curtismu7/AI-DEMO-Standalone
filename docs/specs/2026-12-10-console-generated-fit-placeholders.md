# Console generated-diagram fit and placeholder-panel spec

**Status:** implementation, source gates and isolated built-image browser verification passed; complete exact-diff implementation review ACCEPTED with no P0–P3 findings. Matching-head CI and publication approval remain pending. Uncommitted and undeployed.  **Owner:** curtismu7

## Goal

Make mcp-elicitation-LAB's generated request-flow diagram large enough for its full route bounds, rather than shrinking it into 120px. Keep the lab's **Agent activity** and **Token chain** panels short and saying **“No content”**; complete run evidence stays in Details. Other Consoles retain their existing evidence panels unless they explicitly opt into the placeholder mode.

## Acceptance criteria

1. With no saved height, an unsupplied/generated hop diagram uses the same bounded `diagramContentHeight` measurement as a supplied graph. Complete routes, including repeated/detour corridors, fit without forcing actor labels to tiny text; the canvas may grow as revealed route geometry changes.
2. A saved/manual 120–720px height wins and survives remount. Keyboard, pointer and double-click Reset retain those limits; double-click restores measured content height. Pan/zoom, Reset positions, route selection, numbered labels and Show steps/API calls are unchanged.
3. `consoleEvidence="placeholder"` renders both panel titles and **No content**, with an unsaved height of 96px (heading, padding and one placeholder line), without rendering the trace entries, token list or waiting spinner. Collapse/expand and width resizing continue to work; the short default cannot consume the 600px stacked evidence allowance.
4. Without that optional setting, the existing activity/token lists, saved 200–900px panel heights and unavailable/error/waiting states are unchanged. Show details retains the original run hops and complete evidence.
5. The lab keeps the exact empty/Reset greeting **“Welcome to Ping Air Agent, how can I help?”**, no extra request/turn, tall approvals with a 76px Conversation content row plus 20px padding, delayed replies and Mock-only behavior.
6. At 1600×1000 the completed elicitation run uses measured settled actor/route/full-caption bounds; the earlier **410px** estimate is superseded. Settled labels and adjacent actors may not overlap, dragged actor coordinates update captions, and Reset positions restores both. With short placeholder panels the desktop Chat grid row is **322px** (320px content + 2px border): the measured 45px header, 96px transcript and 179px dock fit without overlap. The transcript scrolls and the complete composer and Send remain reachable below the diagram. Do not reduce label bounds, clip captions or shorten protocol text to conceal overflow. Ordinary full-evidence Consoles retain their established desktop Chat floor and saved evidence sizes. Narrow layouts retain measured stacked-chat sizing and the 96px = 76px content + 20px padding transcript reservation.
7. Browser inspection at 1600×1000 and 375×812, light/dark, shows readable fitted routes and both placeholders; no horizontal overflow. Controls, saved/restored diagram heights, tall approval, delayed reveal, Start over and Details evidence pass. Independent review and CI precede any owner-approved release.

## Unhappy paths

- Empty run: 120px canvas and its explanatory prompt remain; both panels stay short with No content and never imply a token was seen.
- Pending, delayed, failed or unavailable evidence: placeholder mode stays No content; default mode keeps its existing state text. No new request, retry or reveal controller.
- No measured routes/storage unavailable/malformed storage: retain the 120px fallback, and manually saved values remain bounded.
- Long generated detours: grow to the actual route bounds up to 720px; 1:1 maximum fitting does not enlarge actor boxes beyond their own size.

## Out of scope

No diagram-standard visual redesign, actor-layout/caption rewrite, live operation or network access, standalone-lab engine changes, or redesign of the Details views. No merge or deployment without the required review, browser evidence and owner approval.

## Protected / must not break

The 120–720px diagram resize contract, saved diagram/evidence choices, panel collapse and splitters, the 2026-12-10 numbered route/step standard, full Details evidence, tall forms and delayed replies, the exact greeting, kit byte pins and Mock-only safety. Existing consumers need no change.

## Verification plan

Prove the generated-height and opt-in placeholder tests red against the current kit, then run focused kit tests and the full lab gate on the smallest canonical/re-vendored patch. Exercise real Chromium desktop/phone light/dark, including current geometry, controls, remount/reload, Reset and unchanged Details. Hand the exact diff and screenshots to independent reviewers. Leave production untouched pending explicit owner go-ahead.

## Review follow-up

The first exact-diff static review **requested changes**: generated noncompact routes still stopped at 420px, a 96px panel's existing padding could place No content below its visible body, and clearing a populated route retained its measured height. The final candidate explicitly bounds route measurement by 720px, applies placeholder-only centering/padding rules, and passes the diagram's empty state into its existing height hook. Focused canonical regressions are **216/216 PASS**. Browser geometry and the final independent verdict are recorded separately before publication; no earlier browser or review result is carried forward as acceptance of this candidate.

The rebased candidate overcame the unchanged phone tall-approval browser assertion by letting stacked dock rows use their natural minimum, keeping overflow in the bounded outer dock. A later independent exact-patch review **requested changes**: after a drag, a same-cast measured-width change could enter an early return before the later React Flow hooks. The replacement removes that return, keeps existing actors authoritative, and reconciles changed descriptors in a layout effect after every hook commits. Its regression checks both the formerly returning guard and the real drag/hop/media-query/ResizeObserver transition; it failed on the old guard, then passed with the repair. Chromium also dragged, genuinely resized the viewport at 1600→1560px and 375→335px, preserved every actor's graph position and reported no hook/page error. Repaired source evidence is canonical/mock **49 files / 1,346 PASS**, with both production builds passing; the isolated built image is `sha256:e59a6e1d3749e574208a796d559c9e1075eeec61d8024af4269fe6e13f34f782`, with **4/4 positive + 7/7 negative browser groups** and no page errors or outside requests. The independent final complete 25-file patch review was initially held only on the mock README's stale 298px text; the byte-synchronized 322px README passed its recheck, which **ACCEPTED with no P0–P3 correctness or regression findings**. Accepted canonical patch SHA-256: `d525d61e783fb45a476f946f0f9b5744769f16a695eb96a808f03f68def9563b`. That static review did not independently reproduce the supplied runtime gates; it is not owner approval. Publication, matching-head CI, merge and deployment remain gated.
