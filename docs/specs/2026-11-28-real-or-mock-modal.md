# Real-or-mock modal across the labs: spec

**Status:** built in the pilots and about 90 labs (one PR each; 82 labs are merged as of 2026-11-29 and pinned in the superproject, the labs whose modal PR is still open are not pinned yet); component revised twice after independent code reviews: v2 on 2026-11-28 (document-level Escape and Tab trap, `mode={null}` = not known yet, focus restore, stricter P2 check) and v3 on 2026-11-29 ("Got it" closes even when storage writes throw, the dialog scrolls on short screens, P2 needs the import in the rendering file); all labs on v3   **Owner:** curtismu7

## Goal
Every lab opens on a short modal that says **MOCK** or **REAL**, instead of a long red "Simulation —" paragraph plus a Story step that repeats it. The owner finds the paragraph and the Story step ("What is simulated here") heavy to read and present. Rule 2 of STANDALONE-RULES.md (a banner on every tab) is amended to this.

## Decisions (owner, 2026-11-28)
1. **All labs, via shared code:** one shared component, `shared/mode-modal/` (`ModeModal.jsx`, `mode-modal.css`, pin file), vendored byte for byte into each lab's `web/src/mode-modal/`, never edited there (the family's vendoring pattern).
2. **Modal only, no persistent chip.** It shows when the page opens and again when the mode changes; "Got it" or Escape closes it; it stays away for the rest of that browser session (sessionStorage, per mode). It is never shown over Story mode (`suppress`).
3. **The banner element is deleted**, and so is any Story step whose only job was to point at it. Honesty text does not vanish: the modal's line carries the one or two facts the old banner stated that a viewer must not miss (what is simulated, what is measured, hosted vs local), and each lab's help, intro and README wording stays.
4. **STANDALONE-RULES.md rule 2** becomes: "Real-or-mock modal: the app opens on a modal that says MOCK or REAL (shared `mode-modal`); a lab with a measured card or a part that stays simulated in Real says so in the modal's line; product claims need a source, else labelled UNVERIFIED."
5. One PR per lab, in waves, as in the airline-default fleet change. Tier 2.

## Risk the owner accepted
After "Got it", nothing on screen says Mock or Real except the lab's own Mode control. A screenshot or video frame taken after dismissal carries no label. Mitigation: the lab's existing Mode selector and "simulated" labels on cases and cards stay; a recording must show the modal or a mock/real label in frame (VIDEO.md to be updated when a lab is next recorded). Released videos are not re-recorded by this change.

## Acceptance criteria (each a check, per lab)
1. The lab vendors `shared/mode-modal/ModeModal.jsx` and `mode-modal.css` byte for byte into `web/src/mode-modal/`, with `mode-modal.sha256`; the lab's repo-check lists the pin and passes (a changed byte fails it).
2. Fresh load in a browser with empty sessionStorage shows the modal (`data-testid=mode-modal`) saying MOCK, or REAL when the lab is in Real, with the lab's own line (two short sentences; a hedge a test pins is kept and the test re-pointed); "Got it" closes it; reloading in the same session does not show it again; switching Mock/Real shows it for the new mode.
3. No old banner remains: no element with `data-testid` `sim-banner`/`banner` or class `banner` that carries the simulation paragraph, no `Banner.jsx`/`SimBanner.jsx`/`SimulationBanner.jsx`, no lab-owned banner CSS left unused (`.banner` in the pinned `standalone-ui.css` stays); a test asserts the banner paragraph is absent.
4. The lab's honesty tests still pass, re-pointed to the modal where they asserted banner text (for example "decides nothing real", "not hosted", "measured on a real tenant"), so no required honesty sentence is lost.
5. Story (where the lab has it): no step points at the banner; `captions.md`, `storyScript.js`, the lab's `take.py` WALK list, the order test and the parity test agree (no orphan caption, no missing one); the modal is `suppress`ed while Story is on; Story still walks.
6. Presenter mode and any "hosted" or "unknown" banner state (A2A-style labs): the facts the old banner stated per state still reach the viewer, in the modal's line for that state or in the lab's existing page text; a test covers each state the old banner had.
7. The lab's own full test suite passes (counts pasted in the PR), the build passes, and the page was loaded in a real browser at 1920x1080 and 1800x1169 with screenshots read: modal visible and centred, nothing overlapped, closes, page usable behind it. Story walked if the lab has it.
8. No new dependency. No AI attribution anywhere. `curtismu7` account.

## Unhappy paths (each needs a check)
- **sessionStorage blocked or write-protected** (private window, full quota): the modal still shows, and "Got it" closes it for the rest of the page load (an in-memory flag, filled when the write throws; shared component tests).
- **Unknown or missing mode**: a mode that is not MOCK/REAL reads as MOCK, the cautious label (shared test); `mode={null}` shows nothing, and a lab passes it while its mode is not yet known and also when the call that supplies it fails, so a failed `/api/info` shows no label at all (deliberate: a wrong label is worse than none). This also means a Real lab never flashes MOCK while `/api/info` is in flight (lab test).
- **Mode switched Mock to Real** in the same session: REAL appears even though MOCK was dismissed (shared test).
- **Escape / keyboard**: focus lands on "Got it" when it opens; Escape closes it; focus returns to the opener. Tab and Shift+Tab cycle through interactive dialog content (including a lab-supplied link) and wrap at either end, while other page keyboard behavior stays held back.
- **Story on at load** (localStorage says story or `?story`): no modal.
- **Lab with no Mock/Real control** (always mock, or always real): pass the fixed mode and a line that says what is true; do not invent a switch.
- **Lab whose banner showed non-mock facts** (tenant, hosted, "needs .env"): those facts go in the line or stay in page text; the agent says in the PR what was moved where.
- **Test that clicks through the page** may be blocked by the overlay in a real browser (not in jsdom): a Playwright or walk script closes the modal first; say so in the PR.
- **Long or odd text in `lines`**: the dialog wraps (max 28rem); check with the lab's longest line.

## Out of scope
- Re-recording released videos, and changing recorded video frames. Labs with a video update `take.py` only so it still runs.
- Changing the labs' help text, intro paragraphs, "simulated here" badges, Mode controls, or any honesty wording outside the banner.
- A persistent MOCK/REAL chip (the owner chose modal only; add later if wanted).
- Labs with no web UI.
- AI-DEMO2 (not a standalone lab).

## Protected / must not break
Demo mode looks exactly as before except the banner is replaced; Mock/Real switching and the 409 "Real is owner-gated" behaviour; Story, Play for me and the parity tests; the UI-standard and conformance checks (`check-ui-standard.sh`); vendored pins (`standalone-ui.css`, floating-dialog, help-dialog, talk-track, story); no secrets or tenant values in a public repo.

## Verification plan
- Shared: `shared/mode-modal/ModeModal.test.jsx` (18 tests) run by vendoring into a lab with vitest; pin file matches.
- Per lab: the lab's `npm test` (Air first, else local, say which), `npm run build`, a Playwright walk with screenshots read, then `/code-review` on the diff.
- Process: one worktree and one branch per lab (`feat/real-or-mock-modal`), PR per lab, no force-push, no merge until the owner says "merge N" (or a list). Status table in `shared/mode-modal/ROLLOUT.md`, updated by a docs PR as labs land. After merges, the AI-DEMO-Standalone superproject pins are bumped by the usual pin PRs.

## Waves
Pilot first (cedar-in-privilege done; cedar-act-sub, agent-audit-trail, ai-guard-demo to prove the runbook on the three banner shapes: `Banner.jsx`, inline in `App.jsx`, `SimulationBanner.jsx`), then the rest in batches of five, alphabetical, listed in `ROLLOUT.md`. Labs pinned by a released video (poppy-*, spiffe-issuer, hitl-mfa-lab, pf-privilege-obo, cedar-*) edit `take.py` as above and go with their own PR. A lab that needs a design decision stops and is listed in `ROLLOUT.md` under "Needs a decision".
