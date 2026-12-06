# top-menu

The standardized right side of the shell bar for every -LAB app, owner-approved
2026-11-11; final-UI header layout approved 2026-11-29 (spec:
`docs/specs/2026-11-29-final-ui-standard.md` §5, mock: `docs/final-ui-standard/after-shell.html`).

Layout: ONE right-aligned row from 900px up (brand + nav stay on the top line at the
left); below 600px the bar shows brand + Mode + a Menu button that opens a sheet with
the nav (children) and the tools. **Sign in stands alone** — absolutely centered on the
top line; the app's `shell-bar` must set `position: relative` for the slot and the
View popover/sheet to position against it.

Row: 1. `mode` — Mock | Real SEGMENTED control (neutral; Real shows a lock and
        "owner only" tooltip when not configured, wired to /api/mode)
     2. `vertical` — industry selector, where the lab has verticals (hidden below 600px)
     3. `present` — Present toggle, one name everywhere, shortcut P (icon + label; label
        visually hidden 600–1199px)
     4. `talkTrack` — talk-track/script toggle
     5. `shelfUrl` — Shelf link with the external icon (label hidden 600–1199px). A lab without the
        URL at hand passes `shelf` instead (`true`, or `{ apiUrl, headers, credentials }` for an opt-in
        explicit path or when every request must carry the lab's headers). Without `shelf.apiUrl` TopMenu asks the lab's native `GET /api/shelf` (vendor
        `shared/shelf-link-server`) once and shows the link when that returns a URL. With `shelf.apiUrl` that explicit URL is used instead. The request sends cookies (`credentials`
        defaults to `"same-origin"`); without an explicit URL, the lab-proxy's `lab` cookie routes it to the lab
        itself. Use it in place
        of a `<ShelfLink/>` child, never with one
     6. `help` — the lab's documentation (icon button; a link when `href` is given, otherwise
        a button that calls `onClick`, default: go to `#readme`)
     7. View menu — theme (System/Light/Dark) and text size (S/M/L + A−/A+) in ONE popover;
        the same body is repeated in the phone sheet
     8. `version` — About/version button (from the lab's VERSION file)
     9. `onReset` — Reset button
     `showSignIn` + `signedIn` — Sign in (the bar's one primary), shown only when Real
        mode is active and the lab needs auth; shows "Signed in as …" + Sign out when in
     `extra` / `children` — lab-specific controls / the bar's nav (repeated in the sheet)

The bar's visual block (container query `shell`, `.seg`, `.tbtn`, `.pop`, `.sheet`,
`.mode-chip`, the 600/1199 container steps) lives in the SHARED `standalone-ui.css`
so every lab and the mock agree; this component only owns its rows, the sign-in slot
and the label chrome. Sizing: 56px one row from 900px up; at most 64px at 375px.

`mode.realHint` is the Real side's tooltip while Real is unavailable; pass
`mode.realHintAlways: true` to show it while Real is available too (off by default, so a
lab's existing option titles do not change).

Colours: the controls' fill, text and border read only the shared tokens (`--surface-2`,
`--text`), so they follow the theme and the `P10` pattern check passes. No colour
literals and no component-local colour variables here; a lab that needs a different
look changes the shared tokens, never this file.

## Vendor into an app

```sh
mkdir -p web/src/top-menu
cp "$META/shared/top-menu/TopMenu.jsx" "$META/shared/top-menu/top-menu.css" web/src/top-menu/
(cd web/src/top-menu && shasum -a 256 TopMenu.jsx top-menu.css > top-menu.sha256)
```

Import `top-menu.css` once (e.g. in `main.jsx`). Controlled component: theme and
fontSize state live in the app. `applyFontSize(step)` sets the root `--fs`; add
`html { font-size: var(--fs, 16px); }` in the app stylesheet to make it take effect.

Check the vendored copies: `scripts/check-top-menu.sh` in the meta repo.

## Page scroll (criterion 27, owner 2026-12-06)

`TopMenu` installs `pageScroll.js` once: hold the left button, then the right, and drag or turn the wheel to move the page (or the
full-screen panel). Vendor `pageScroll.js` with `TopMenu.jsx` (it is imported) and pin it beside it. The cursor rule is in
`top-menu.css`; its source is `page-scroll-cursor.svg` (reference only, not vendored). `shared/agent-run/rightDragScroll.js` re-exports
the same function, and two installs share one set of listeners. Spec: `docs/specs/2026-12-06-page-scroll-one-gesture.md`.
Known limit: the gesture adds its window wheel listener (capture) when the chord starts, so a window capture wheel listener that a page
registered before that still sees the chord's wheel events. None exists in the kit or the labs today; if one is added, have it ignore
events while `html.rds-dragging` is set.
