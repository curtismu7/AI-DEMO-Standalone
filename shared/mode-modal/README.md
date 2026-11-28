# mode-modal: one word, MOCK or REAL

`ModeModal` (owner, 2026-11-28) replaces the long "Simulation —" banner. When the page opens it shows a big **MOCK** or **REAL**, one short line and a "Got it" button. It comes back only when the mode changes, and not over Story mode. Spec: `docs/specs/2026-11-28-real-or-mock-modal.md`. Runbook and status: `ROLLOUT.md` here.

## Vendor it

1. Copy `ModeModal.jsx` and `mode-modal.css` byte for byte into `web/src/mode-modal/`, plus the pin file `mode-modal.sha256`. Never edit the copy; change this folder first.
2. Add `{ dir: "web/src/mode-modal", pin: "mode-modal.sha256" }` to the lab's vendored-component pin list (in `scripts/repo-checks.mjs` or its equivalent).
3. Render `<ModeModal mode={source} lines={{ mock: "...", real: "..." }} suppress={storyOn} />` once, near the root of the app. `mode` is the lab's own Mock/Real state (`"mock"` or `"real"`); anything else reads as MOCK.
4. Delete the old banner element and component; nothing else should still say "banner".

## Props

| Prop | Default | Meaning |
|---|---|---|
| `mode` | `"mock"` | `"real"` shows REAL; anything else MOCK |
| `lines` | `DEFAULT_LINES` | `{ mock, real }`: the lab's own one or two sentences. Keep what the old banner said that matters (what is simulated, what is measured, hosted vs local); drop the rest |
| `suppress` | `false` | hide it (Story mode is on) |
| `storageKey` | `"mode-modal"` | sessionStorage prefix; the "seen" flag is per mode, per browser session |

Test ids: `mode-modal` (the dialog, `data-mode="mock|real"`) and `mode-modal-ok` (the button). The component's own tests are `ModeModal.test.jsx` here; the lab's tests cover its wiring.
