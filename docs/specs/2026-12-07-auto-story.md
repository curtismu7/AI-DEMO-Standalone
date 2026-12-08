> **Current standard (owner, 2026-12-08):** every lab opens on the **Console**; **Show details** opens **Agent + Evidence** (`docs/specs/2026-12-08-console-then-details.md`). Where this page says otherwise about layout, the standard wins.

# Auto Story: every lab's Story built from its run (criterion 31, proposed)

**Status:** agreed 2026-12-07 (owner answered the five questions below). Build after kit round 6 (A2) and the top-menu change (4b); criterion 31 is added to the final UI standard when the shared code merges.   **Owner:** curtismu7   **Tier:** 2 (colleagues present with Story; 25 labs' walk-throughs change)

## Goal

Story mode is in only 25 of 135 labs. The shared overlay exists, but each lab's script, wiring and words were written by hand, so the rollout stopped. Every lab on the Agent + Evidence kit already produces its run as labelled steps (the hops), and those steps are what a Story narrates. **Auto Story** builds the walk-through from the lab's data and its run, in shared code. Every converted lab gets Story with no lab code, and a future change to Story's look, words or behaviour is one edit in one shared file (owner, 2026-12-07: "make sure this is reusable component so we can change UI, colors, etc in the future, even functionality and it gets applied to all apps").

## Owner decisions (2026-12-07, binding)

1. **The control is the existing Demo | Story in the top bar** (top-menu T2, `demoStory`; it already collapses to one Story toggle on a narrow bar). It is not the bar's one extra, which stays the view switch (criterion 29.3). `?story=1` still starts it.
2. **The walk starts in the consumer view, then moves to details.** The visitor's experience comes first (the site, the panel, the plain answer), then Show details and the steps.
3. **Prompts: one per outcome, up to three**, from the lab's What to type list: one allowed, one narrowed or held, one refused, as far as the lab has them.
4. **All 25 hand-written labs move to auto Story.** Their hand-written words survive as **per-step overrides** where they fit an auto step. There is one Story system, not two.
5. **Reusable only.** Look, words and behaviour live in shared files. A lab holds data only (decision 4's overrides included).

## Design

### What a lab provides (data only)

| Data | Where | Already exists? |
|---|---|---|
| Title and one-line lead for the opening slide (rule 29's `## Header`) | `site.js` `story: { header, lead }` (criterion 29's data file) | new two fields |
| The prompts, each tagged with its Mock outcome (`allowed`, `narrowed`, `held`, `refused`, `handoff`) | the lab's prompt list | the prompts exist; the tag is new |
| Optional word overrides | `story/captions.md`, keyed by the auto step keys below | the 25 labs' existing files, re-keyed |

Nothing else: no `storyScript.js`, no `storyWiring.js`, no `StoryRoot.jsx`, and no lab CSS for Story.

### Shared files (all in `shared/story/`, one pin; the view part in `shared/agent-run/`)

| If the owner changes … | Edit only |
|---|---|
| the walk's order (consumer first, which slides, how many prompts) | `shared/story/autoScript.js` |
| the words for a kind of step (a token issued, a gateway allow, a refusal, a hold) | `shared/story/storyPhrases.js` |
| how bubbles, slides, rail and spotlight look | `shared/story/story.css` (tokens only, after A0) |
| pacing, Play for me, holds | `shared/story/hold.js`, `engine.js` (already shared) |
| how Story drives the page (switching views, sending a prompt, answering a hold, reading the run) | `shared/story/autoHost.js` |
| how Story starts and stops, and its control | `shared/top-menu` T2 (already shared) + `shared/story/useStoryView` |
| which view Story uses at each moment | `shared/agent-run/ConsumerViews.jsx` (a `story` prop) |

`useAutoStory({ labId, site, prompts, overrides })` is the one hook a lab calls, inside `ConsumerViews`; the kit wires it, so in practice the lab passes `site`, `prompts` and nothing more.

### The generated walk (`autoScript.js`)

Each step has a stable key, so an override can replace its words.

1. **`opening` slide.** `## Header` is `site.story.header`, the lead is `site.story.lead` (rule 29). In Mock, the shared "simulated" slide comes first with the same header.
2. **For the first prompt (consumer view, decision 2):**
   - `ask-1`: a bubble on the launcher or panel ("The traveller asks the assistant"), then a prompt step that pre-fills the prompt and says "press Send".
   - `answer-1`: a bubble on the consumer turn, which says what the visitor sees (the answer's first sentence, `{answer}`).
   - `details-1`: a bubble on Show details; Story switches to the details view (`ConsumerViews`), and the agent keeps the same run.
3. **Each hop of that run (details view):** `hop-<kind>-<i>` (the i-th hop of that kind in the run; never the hop number, so an override survives a hop added in front), a bubble targeting that step in the evidence (the Flow or Sequence row; A4 adds a `data-hop-index` attribute to those rows in the shared evidence views, which have no such marker today). Its words come from `storyPhrases.js` by hop kind and verdict, filled **only with fields the hop carries** (actor labels, scope, decision, the answering system). A missing field gives a shorter sentence, never a guess (README: "say only what the run proved"). Consecutive hops of one system form one chapter (`scene`), so the rail reads "PingOne · Gateway · Tool".
4. **A held run:** the hop phrase says who holds it, and a prompt step says "press Approve on the phone" (or Deny, from the phrase file). The kit's Beat answers it in Play for me.
5. **`verdict-1` slide:** the outcome word and what decided it (the deciding hop's system and its reason, when the hop carries one).
6. **Prompts 2 and 3 (on the details page):** `ask-n`, then hops, then `verdict-n`, shorter: one bubble per system rather than per hop.
7. **`close` slide:** the systems that decided, in order, and "Exit returns you to the page".

Exit restores the view the visitor started from, and Start over (criterion 25).

**Prompt choice (decision 3):** from the tagged prompts, the first `allowed`, the first `narrowed` or `held`, and the first `refused`, in list order; with fewer kinds, fewer prompts. Hand-offs are skipped. A test runs each chosen prompt in Mock and fails if its outcome differs from its tag.

### Overrides and the 25 migrations (decision 4)

- `story/captions.md` keeps its format. A section whose key matches an auto step key (`# Step: answer-1`, `# Slide: verdict-1`) replaces that step's words. A key that matches no step fails a lab test ("override `x` has no step"), so overrides cannot rot silently.
- An override replaces words only, never the order, targets or behaviour, so a shared change to the walk still reaches every lab.
- **Migrating a hand-written lab:** map each of its sections to the auto step it describes and re-key it. Words describing a step the auto walk does not have are dropped, and the PR lists them for the owner. Its `storyScript.js`, `storyWiring.js`, `StoryRoot.jsx` and lab Story CSS are deleted.
- **Videos:** a lab whose video is recorded from its Story (`take.py`) keeps its published video. Its next take reads the generated script from `/api/story` through the shared tools, so the video and the live Story share one source again. Re-recording follows `VIDEO.md` and needs the owner's go. Until then, the lab's take-parity test is replaced by a test that the generated script is stable for the lab's Mock run.

### Rules that stay

Next/Back with no timers. Play for me with speeds from `hold.js`, and the readable-hold ceiling (`unreadable(doc)` runs over every lab's generated walk in a test). Mock labelled simulated, with no network call of its own; a recorded run (criterion 30) keeps its badge. Starting Story docks the agent and turns Show each step on (criteria 16 and 25). Story never runs over the mode notice.

## Acceptance criteria (each a runnable check)

1. Shared tests (`node --test shared/story/*.test.mjs`, kit tests):
   - `autoScript` builds the walk for a fixture lab with three tagged prompts, and for one with only `allowed` prompts (one prompt, no empty sections);
   - every phrase in `storyPhrases.js` fills only from hop fields, and a hop without a reason gives the short sentence;
   - an override replaces one step's words and nothing else; an unknown override key fails;
   - `unreadable()` is empty for the fixture walks;
   - Exit returns to the starting view, and the run is not re-run when Story switches views (29.1).
2. Per lab (Phase B), in Mock, the generated walk:
   - plays to the end with Play for me at Normal;
   - its chosen prompts' outcomes match their tags;
   - every bubble's target exists (no skipped bubble on the default run);
   - and the lab has no `storyScript.js`, `storyWiring.js` or Story CSS (ui-patterns check).
3. Browser: walk with `shared/story/tools/walk.py` at 1920×1080 and 1800×1169, light and dark, and read the screenshots. It starts on the site panel, moves to details after the first answer, and ends back on the site.
4. The 25 migrated labs: the PR lists each dropped hand-written section, and the owner sees the list before merge.

## Unhappy paths

- A lab with no tagged prompts: Story says "This lab has no prompts to walk yet" on the opening slide, and the ui-patterns check flags the lab (advisory).
- A run that fails or times out: Play stops with the message (engine rule); Next shows the verdict slide with the error, never a fake success.
- A hop kind with no phrase: a generic phrase from the hop's label ("<from> → <to>: <label>"), and the kit test lists unknown kinds.
- A hold in Real: Story waits for the presenter; Play for me never approves in Real.
- A narrow screen (under 900px): Story runs on the stacked page, and bubbles target the visible step list.
- Overrides that make a slide unreadable: the readable-hold test fails the lab PR.

## Out of scope

- Writing new hand-crafted Stories.
- Recording videos (separate, `VIDEO.md`, owner's go).
- Labs not on the Agent + Evidence kit: they get auto Story in their wave, and a hand-written lab outside the sweep keeps its Story until its wave.

## Protected / must not break

- The Story engine's contract (Next/Back, Play, holds, rule 29's header).
- Published videos.
- Criterion 29's one agent and one run.
- Criterion 26's five views.
- Mock makes no network call.
- No lab edits a vendored copy.

## Verification plan

Shared PR A4 (tests first, independent review). Then each lab in its wave PR (B8), with walk screenshots read. Migrated labs list their dropped words for the owner. Merge only on the owner's "merge N".
