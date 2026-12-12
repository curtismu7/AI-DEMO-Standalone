# Compact promise header spec

**Status:** agreed; implementation in progress  **Owner:** curtismu7

## Goal
Replace everyday four-card Console teaching with a short dark promise banner. Preserve the lab's title, summary, API disclosure, optional More-about link and complete four-step guidance. Detailed teaching and APIs remain one explicit disclosure away, not discarded.

## Acceptance criteria
1. Wide Console shows the title, one-line promise, visible APIs control and optional More-about control in one dark banner, target ~85px; no four everyday teaching cards.
2. Detailed step explanations exist only behind the banner disclosure, with correct button/expanded semantics and keyboard focus. Expanding preserves useful height and page scroll, never modal or overlapping the working columns.
3. Wide and compact/tablet/375px layouts read naturally and wrap long titles/promises; toggle and optional link remain visible, with a compact natural-height variant above the diagram.
4. Existing Console/Details lifecycle, starter behavior, actor position, labels, columns, editable Composer, Reset and Real/Mock state are unchanged. Header uses existing dark shared surfaces/text/link colors/theme tokens in both themes.
5. Shared and mirror sources/pins change byte-identically; focused assertion red/green and shared tests, build and browser checks prove the result. Previously unmerged in-flight auth fixes are not folded into this independent change.

## Unhappy paths
Long title/summary, four explanatory steps always present, compact/tablet/375px, expanded APIs, dark theme, optional links, no preset run, narrow text not clipped, keyboard-only operation.

## Out of scope
No Console kit wholesale prescription redesign, palette/font system change, actor/diagram redesign, fleet claim, Real/credential change, new general modal, hidden or disposed explanatory content, arbitrary feature branch changes.

## Verification
Failing-first header-contract and semantics tests; canonical shared/synchronized byte-pin and CI mock gates; desktop/phone actual Chrome with light/dark, long title and disclosure; inspect measured computed sizes; independent exact diff review before merge. Lab vendor/adoption only after canonical merge, using byte-identical files/pin; verify the existing app layout and Real gating metadata only.
