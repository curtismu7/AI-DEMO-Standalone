# Console presenter guidance spec

**Status:** agreed  **Owner:** curtismu7

Owner's words, 2026-12-10: "ok so how does the demoer know what they are demoing?", then "all 3" (for the three fixes below).

## Goal
A presenter who has never seen the lab can tell, from the Console alone, what each preset demonstrates before running it, what to say while it runs, and what it proved when it finishes. Today a preset shows only its prompt text, the feature name appears only in Details after the run, and the talk track lives only in `docs/talk-track.md`.

## The standard (every Console)
1. **Labelled presets.** Each preset card shows three lines:
   - **Title** in bold: the chapter or use-case code and the feature in plain words, for example `C1 · MCP doors: allow all, some, block`.
   - **Shows:** one line, about 90 characters at most, saying what the run proves, for example `Shows: the same booking gets three answers from three door policies.`
   - The prompt text, as today, in the muted colour. Picking the card still types this prompt in and sends it.

   A lab supplies `title` and `shows` on each prompt. A prompt without them renders as today, and the lab check reports it as a NOTE.
2. **Talk track in the header.** The Console's header shows the shared `TopMenu` **Talk track** toggle (control T4) when the lab supplies talk-track lines. When it is on, a compact panel above Chat shows the say-lines for the preset picked last, or the lab's opening lines before any pick. It stays at most 4 lines and scrolls inside itself, it is off by default, the choice is remembered per lab, and it never pushes Send below the fold. The lines come from the lab's data (the same source as `docs/talk-track.md`), never typed into the kit.
3. **Result card on the Console.** After a run, the Console shows the run's decision card directly under the diagram header: the outcome word with its shape (PERMIT, DENY, MIXED, HELD), the feature title and the one-line reason, from the same decision the Details Evidence column shows (`bannerOf`). It is one line high, plus a second line on a phone. It is hidden before a run and after Start over, and it is never shown for a step that did not report.

## Acceptance criteria (runnable checks)
1. Kit unit test: a prompt with `title` and `shows` renders both lines above its text; a prompt without them renders only the text; the card's accessible name contains all three.
2. Kit unit test: the Talk track toggle renders only when the lab passes talk-track data; it is off on first render; when on, it shows the last-picked preset's lines, else the opening lines; the state is remembered across a remount.
3. Kit unit test: no result card before a run; after a run, the card's word and text equal the Evidence column's decision; Start over removes it.
4. Browser (1600×1000, about 1440×900, 375×812; light and dark): the first-viewport check still passes with the talk track on and with the result card shown; the minimum font is at least 13 px.
5. Per lab: every preset has `title` and `shows`; the talk-track lines exist for every preset; Mock and a stubbed Real run show the same title and result card.

## Unhappy paths
- A lab with no talk track: no toggle.
- A very long `shows`: cut with an ellipsis, the full text in the tooltip.
- A refused or held run: the card shows the word and shape; red only for a deny.
- A Real run that errors: the card says what was observed and claims nothing more (the honest-outcome rules).

## Out of scope
Story mode, Present mode, the Details view (unchanged), new chapters.

## Where it is built
- The kit parts go in phase 1 of `docs/HANDOFF-2026-12-10-console-diagram-standard.md`: `shared/agent-run` (`ConsoleViews` preset card, talk-track panel and result card), with `TopMenu` T4 already in `shared/top-menu`.
- The lab data goes in phase 2: `title`, `shows` and the talk-track lines on every preset, starting with ai-control-LAB's 14 chapters, written from its `docs/talk-track.md`.
