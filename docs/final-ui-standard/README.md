# Final UI standard: mock pack

The visual reference for `docs/specs/2026-11-29-final-ui-standard.md`. Start with `BUILD-MAP.md` for binding D1–D7 decisions; `docs/specs/2026-12-01-shared-gates-a5.md` records the implemented A1–A6 comparison, evidence and known limitations. Behavioral lessons learned during that build have been folded back into the standard; these static mocks do not encode every runtime edge case. Open `index.html` in a browser (serve the folder, for example `python3 -m http.server 8650 --bind 127.0.0.1`, so the relative `assets/` and icon links resolve).

- `assets/final-ui.css`: the normative token and component values the guide refers to. When the guide and this file disagree, this file wins; report the gap.
- `assets/icons.svg`: the one icon set (24px grid, 1.75 stroke, `currentColor`).
- `after-agent-run.html`: the chat drives the opt-in Flow view hop by hop. Covers Allow, Refuse, and Hold with Approve or Deny.
- `after-shell.html`: the one-row header, the mode modal, notices, the Now line, verdict banners and status chips.
- `after-dialogs.html`: human beats docked in the chat, floating help, and the destructive confirm modal.
- `after-components.html`: palette with measured contrast, type scale, buttons and selection, chips, cards, forms and data states.
- `after-story.html`: the seven Story and video effects (spotlight, proof counter, chapter rail, Allow | Refuse, claim chips, run receipt, three lengths) in light and dark, mirroring `shared/story/overlay.js`.
- `after-hitl-full-app.html`: the whole HITL MFA Lab as one working app (four tabs, nine scenarios, five evidence views, Story with spotlight, proof counter and chapter rail). Approved by the owner 2026-11-30; `docs/HITL-FINAL-UI-TARGET.md` says what is normative.
- `alt-hallmark.html`: the same agent page under Hallmark's restraint, for comparison.
- `DESIGN-BRIEF.md`: the brief the pages were built from (direction contract, owner decisions, scenario data).

**Before screenshots are not committed.** The owner's rule is that screenshots never go in a repo. Each page's "Before" pane therefore shows broken images here. The full before/after pack, with the 22 captures from 2026-11-29, is the owner's private review artifact linked in PR #762.

Mock data only: hosts are `.example`, and names and ids are invented.
