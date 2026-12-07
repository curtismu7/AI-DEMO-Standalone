# Final UI standard: mock pack

The visual reference for `docs/specs/2026-11-29-final-ui-standard.md`. Open `index.html` in a browser (serve the folder, for example `python3 -m http.server 8650 --bind 127.0.0.1`, so the relative `assets/` and icon links resolve).

- `assets/final-ui.css`: the normative token and component values the guide refers to. When the guide and this file disagree, this file wins; report the gap.
- `assets/icons.svg`: the one icon set (24px grid, 1.75 stroke, `currentColor`).
- `after-agent-run.html`: the chat drives the opt-in Flow view hop by hop. Covers Allow, Refuse, and Hold with Approve or Deny.
- `after-shell.html`: the one-row header, the mode modal, notices, the Now line, verdict banners and status chips.
- `after-top-menu-2026-12-06.html`: the one top menu (criterion 28, agreed 2026-12-06): each control's type and order, five widths, both themes, menus and sheet open.
- `after-dialogs.html`: human beats docked in the chat, floating help, and the destructive confirm modal.
- `after-components.html`: palette with measured contrast, type scale, buttons and selection, chips, cards, forms and data states.
- `after-story.html`: the seven Story and video effects (spotlight, proof counter, chapter rail, Allow | Refuse, claim chips, run receipt, three lengths) in light and dark, mirroring `shared/story/overlay.js`.
- `after-hitl-full-app.html`: the whole HITL MFA Lab as one working app (four tabs, nine scenarios, five evidence views, Story with spotlight, proof counter and chapter rail). Approved by the owner 2026-11-30; `docs/HITL-FINAL-UI-TARGET.md` says what is normative.
- `after-hitl-full-app-2026-12-06.html`: the same app updated with every standard added since that approval (criteria 21 to 27 of the spec, and criterion 20's "no row of its own"), with a What's new layer (on when the page opens; the header toggle shows the clean mock) that outlines and numbers each change and lists it with its date. Newer items marked; original kept unchanged. The held agent-lane colour (#993) is shown in the legend only, as pending owner decision.
- `alt-hallmark.html`: the same agent page under Hallmark's restraint, for comparison.
- `DESIGN-BRIEF.md`: the brief the pages were built from (direction contract, owner decisions, scenario data).

**Before screenshots are not committed.** The owner's rule is that screenshots never go in a repo. Each page's "Before" pane therefore shows broken images here. The full before/after pack, with the 22 captures from 2026-11-29, is the owner's private review artifact linked in PR #762.

Mock data only: hosts are `.example`, and names and ids are invented.
