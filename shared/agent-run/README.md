# agent-run: the standard agent-run page, as components

**How to adopt it in a lab: `docs/AGENT-RUN-ADOPTION-GUIDE.md`** (steps, engine contract, code examples, tests, checklist).

The page every standalone `-LAB` with a run engine uses: an agent column (left) and an evidence column (right) in the Ping shell.
Owner decisions 2026-11-28: **"Agent run" is the first and default tab**; the lab's existing tabs stay after it, unchanged;
the evidence column has four views (Sequence, Movie reel, Topology, Tokens). Spec and decisions: `docs/ui-audit-2026-11-27/UI-STANDARD.md`.

## Vendor it
Copy every file in this folder into `web/src/agent-run/`, next to `web/src/evidence/`, `web/src/json/`, `web/src/diagram-kit/` and `web/src/error-boundary/` (all five
folders are needed; they import each other by sibling path). Add `import "./agent-run/agent-run.css"` and `@xyflow/react` ^12.12 to the lab.
Never edit a lab's copy: change it here, re-pin (`agent-run.sha256`, added at approval), re-vendor.

| File | What it is |
|---|---|
| `AgentColumn.jsx` | header + status, starter or chat turns, "What to type" / use-case chips, composer. `composer.kind` is `"chat"` (prompt + Send) or `"run"` (one Run button). A turn can carry `extra` (an approval card). The `beat` slot docks the human approval card above the Now line and the composer (see below). |
| `Beat.jsx` | the shared approval card: Request > Policy > Human > Receipt > Executed stepper, Approve / Deny / "Let it expire", and a receipt countdown that ends in "Lapsed". Plain JSX and a tokenized CSS receipt transition. |
| `EvidenceColumn.jsx` | verdict banner, the four view chips, the step detail, the one-row reel strip, and `children` (the lab's own panels, which stay mounted). `views` limits the chips; `graph` gives Topology a diagram-studio document (rule 17); `tokenKinds` adds token-issuing hop kinds. |
| `TopologyView.jsx` | who talks to whom, on the shared `diagram-kit` + React Flow, drawn from the run's hops. |
| `TokensView.jsx` | the tokens issued in order and what each exchange changed, through the shared `JsonPane` (rule 24). |
| `AgentRunLayout.jsx` | the two-column frame. |
| `useRevealedHops.js` | `useRevealedHops({ hops, runKey })`: live reveal keyed by the run; pauses on a `held` hop and carries on when it is answered; Play / Pause / Replay and speed; instant in test mode and under reduced motion. |
| `PingSpinner.jsx`, `ping-spinner.css`, `branding/ping-logo.png` | the dancing Ping mark. Copy the logo to the lab's `web/public/branding/`. |
| `agent-run.test.jsx` | the component tests; they run in the lab (vitest + Testing Library + jsdom). |
| `Beat.test.jsx`, `AgentColumnBeat.test.jsx` | the approval card and beat-slot tests (same runner; the shared harness supplies the matchMedia / `Element.prototype.animate` stubs in `testSetup.js` for the reveal and animation packages). |
| `agent-run.css` | tokens only. Includes the quiet look of the evidence column (soft pressed buttons, muted lane colours). |

## Every agent has these (owner 2026-11-28; all built in, a lab only feeds data; a lab's own `.agentcol` / `.evcol` / `.turn` / `.composer` CSS must be deleted, it overrides this file)
1. **Up / Down arrow** in the composer walks the prompts used before (Down past the newest restores the half-typed draft).
2. **A drop-down of possible prompts** for the use case just selected (`composer.suggestions`); choosing one fills the box, the visitor edits it and presses Enter.
3. **The dancing Ping mark** while the agent works (in the turn) and while the run is still arriving (in the evidence header).
4. **The Now line** (`now={nowOf(live)}`, `nowLine.js`): one sentence of what the run is doing, read from the newest hop. Only held, done and stopped are announced to a screen reader, so a run that fills in does not read out every step.
5. **Smart scroll** (`smartScroll.js`): new turns follow only while the visitor is at the newest end. Scrolled up to read, they are not yanked away: a "New reply / N new · Jump to latest" pill appears. A message they send always scrolls into view. What comes into view is the part they need: an approval card first, else the whole turn when it fits, else the whole reply, else the turn from its top. The scroller is a labelled, keyboard-focusable region, and the turn list is a polite live region so a reply is spoken.
6. **Try next chips** (`tryNext.js`): a prompt already used drops out of the chips (label becomes "Try next"); "Show all (N tried)" brings them back. Items with `stops: true` (or `outcome: "DENY" | "HOLD"`) sit in their own "Try a case that stops" group. `chips.tryNext = false` turns it off (runner use cases are run again on purpose).
7. **Save run (JSON) and Replay** in the evidence header (`runFile.js`; `onReplay={live.replay}`, `saveTurns={turns.slice(-1)}`: the turn of the run on screen), stay in the header once a run has started and are `aria-disabled` (with a reason) until the run is complete. The file is `{ format: "agent-run/1", turns, hops }`, plain data only.
8. **A copy button on every reply** (`CopyButton.jsx`, promoted from pf-array-claims-LAB; adds a "Not copied" state and a timer cleanup).
9. **A governance line under a reply** (`governance.js`, `turn.governance = governanceOf(hops)`): says only what the hops show. A mock run says "Simulated check (mock gateway and policy)", only a real run says "Ping checked this run", no check hop means no line.
11. **Busy means busy:** Send, Run and the chat chips are off while `composer.running` or any turn has `working: true` (so a double send cannot start two runs); a chip pick hands focus to the composer.
10. **An accessible disabled Send / Run** (give the Run button a `disabledReason`; two columns on one page pass different `composer.inputId`s): `aria-disabled` plus `aria-describedby` giving the reason ("Type a message to send.", "The agent is working...", `composer.disabledReason`); it stays focusable. The Run button no longer uses native `disabled`; `aria-disabled` buttons get the same inactive look (`agent-run.css`).

## One interface everywhere (owner 2026-11-28)
Going from one agent demo to another, the agent interface is the same: same columns, same chips, same composer, same four views, same colours. A lab supplies data and its own panels through the slots; it does not restyle or rebuild the page. A fleet check enforces it (rule AR1 in `scripts/check-ui-patterns.mjs`, planned): a lab with an agent-run view vendors `agent-run/` with a matching pin and defines no `.agentcol` / `.evcol` rules of its own.

## Needs from the canonical `shared/evidence`
`SequenceView` `castHops` and `actorStrip={false}` (added with this folder). A lab re-vendors `evidence/` first.

## Added for the lab adoption (owner 2026-11-28; UI-STANDARD amendments 1-3)
- **Prompt picker** (`AgentColumn picker={{ heading, label, groups:[{ label, items:[{ id, text, title, testId, onPick }] }] }}`): "What to type" as a drop-down with one group per kind ("Runs here" / "Opens its own app"). Choosing sends (calls `onPick`), the select returns to its heading, focus goes to the composer; locked while the agent works; a prompt already used reads "· tried". Use it instead of a chip wall; `chips` (Try next) stays for labs with a short list.
- **Evidence starter** (`EvidenceColumn starterCast`): before the first run the column shows a starter card (the cast) and one line under each view chip (`evidence-starter`, `<view>-starter`); a `viewContent` view keeps its own content. Never a blank column.
- **Tall column**: at >=900px `.agentcol` is `height: max(840px, calc(200vh - 392px))`, not sticky; the transcript scrolls inside; the dock (chips or note, picker, composer) is one block pinned to the window's bottom edge. A lab's own `.agentcol` height rules must go. Because the column is taller than the window, a new reply that would sit below the fold or behind the dock also scrolls the PAGE the little that is needed (never so far that the top of the reply leaves the window). **Superseded by owner decision D1 (2026-11-30): the column is now sticky and viewport-capped, the Now line lives in the dock — see "The approval Beat in the chat" below.**
- **`useRevealedHops({ animate, holds })`**: `animate: false` shows a finished run at once (use it for any run the lab is only re-showing: an old result picked again, a persona or Mock | Real switch; animate only the run just received). `holds: "terminal"` (with `EvidenceColumn holds="terminal"`) is for a simulated hold nobody answers: it is shown, the reveal does not stop, Replay and Save come at the end. Not-run (`skip`) hops are not paced.
- **Decision banner** (`data-testid="verdict-banner"`; the step detail has its own `decision` id): an outcome other than PERMIT / DENY / HOLD shows its own word on a neutral card (never ALLOWED); pass `decision={null}` when the lab has no verdict to claim (guided, identity-provider-only runs).
- **Prompt picker keyboard rule (WCAG 3.2.2):** on the closed select, arrow keys only browse (a hint says "Press Enter to run ..."); Enter sends, Escape or leaving cancels; a mouse or touch choice, or Enter in the open list, sends at once. The select is `disabled` while the agent works.
- **Layout follow:** the column follows its own size changes (the Now line appearing, the dock growing) so the newest reply never ends up under the dock; the Jump to latest pill sits on the dock, always just above the pinned composer; keyboard focus is scrolled clear of the dock; pressed chips carry a bar as well as a tint.
- **`onSkip` / `skip()`:** a "Show all steps" button while a run is being drawn; a run that ends on a hold reads "Stopped ... (a hold: the run ends here)" in the Now line; `noViewText` for a lab's own no-view wording.
- **Lab turns with `renderTurn`** replace the default turn, so the spinner, the Copy button and the governance line are NOT automatic: import `PingSpinner`, `CopyButton` and `governanceOf` and put them in the lab's turn.

## Rules the components keep
- Presentational: they show what the engine produced. The agent's reply, the verdict and every view are derived from the hops; nothing is invented.
- The shared evidence, JsonPane and diagram-kit components are used unmodified; the quiet look is scoped override CSS in `agent-run.css`.
- A lab's own panels go in `EvidenceColumn` children and show only what really ran (never a skipped hop's data).
- Mock and Real: the hops come from the engine in either mode; the Mock/Real toggle stays in the header (rules 19, 26).

## The approval Beat in the chat (wave 2 A3; final-ui §4.5, owner decisions D1 and D2)
Human beats (consent, MFA, push, CIBA, Privilege) dock in the chat instead of opening a modal over the flow:

```jsx
import Beat from "./agent-run/Beat.jsx";
<AgentColumn agent={agent} now={nowOf(live)} turns={turns} composer={{ kind: "chat", onSubmit, running }}
  beat={pending ? <Beat title="Approve moving $300?" description="The policy needs a human for this amount."
    onApprove={async () => gate.approve(pending)}        // resolves { outcome: "receipt", receipt: "rc-1", expiresAt }
    onDeny={async () => gate.deny(pending)}              // resolves { outcome: "denied" }; omit when the beat has no server deny (an MFA device challenge)
    onExpire={async () => gate.expire(pending)}          // optional; only then is "Let it expire" shown
    onOutcome={(r) => setOutcome(r)} runKey={pending.id} /> : null} />
```

- **The `beat` slot** renders inside `.agentcol__dock`, above the Now line (now carrying `.now` as well as `.agentcol__now`) and the composer.
  The column sets `data-beat="open"` while a beat is open. Focus moves into the card when it appears, stays on the same container through
  every phase (no re-key), and returns to the composer when it closes — AgentColumn forwards the composer input ref to a `<Beat>` itself.
- **One red button:** while a beat is open Send and Run are greyed (`aria-disabled` plus the reason "An approval is open. Answer it first, then
  send another message.") and never submit. A running agent keeps its own "The agent is working" reason.
- **Stepper (D2, shared):** `steps` defaults to Request > Policy > Human > Receipt > Executed; a lab passes its own labels. `aria-current="step"`
  marks where the card is; the request, receipt and misuse copy stay lab content passed through `children` and the callbacks.
- **Receipt countdown:** `receiptSeconds(expiresAt, now)` rounds UP to whole seconds, so the card never shows 0 while the receipt is still valid;
  at expiry the status chip reads **Lapsed** (`chip[data-tone=wait]`), the clock reads `0:00 remaining`, `onOutcome({ outcome: "lapsed" … })`
  fires once and timers are cancelled on unmount. `expiresAt` takes an ISO string, epoch ms or a Date; the receipt may also be passed as one
  `receipt={{ id, expiresAt }}` object. Controlled `phase="failed"` keeps the decision actions and a **Failed** chip; controlled `phase="executed"` shows **Executed** and the execution confirmation with its receipt id, never "Lapsed". An unparseable expiry shows "Invalid receipt expiry. Try again." (with a Try again button wired to
  `onReset`), never an endless countdown; no `expiresAt` means no clock.
- **Honesty:** a failed approve / deny / expire (a rejected promise, `{ ok: false }`, `{ outcome: "failed" }` or `{ error }`) stays on the prompt
  with the server's reason and reports `outcome: "failed"` — it never looks like a success; an approval answer with no receipt is an error. The
  buttons lock while a call runs (a double click sends one call), and a stale answer after `runKey` changes is ignored without clearing the newer
  call's busy flag. The shared `ErrorBoundary` wraps the beat slot, so a failed card/chunk leaves the composer and the rest of the page available. State changes land in an always-mounted `role=status` region; the ticking clock is not a live region. Reduced motion renders
  the receipt at once.
- **D1 layout (supersedes amendment 3, the tall column):** at 900px and wider `.agentcol` is sticky (`top: var(--s-4)`,
  `height` and `max-height: calc(100dvh - 2 * var(--s-4))`) and only the transcript scrolls. The explicit viewport-sized flex track keeps even a tall dock inside the column. The superseded tall-column height rule is removed; the gold
  height-size breakpoint keeps only the new viewport cap. Below 900px the evidence column comes first (`order: -1`) and the dock sticks to the
  bottom of the screen. Starter prompts collapse to one horizontal row once the chat is talking; secondary selectors and lists retain only their
  ordinary, local scrolling. Never put `overflow: hidden` on `.agentcol` (it breaks the sticky dock).
- **Picker group headings (§3.9):** inside `@supports (appearance: base-select)` the prompt picker and `composer.suggestions` selects use
  `appearance: base-select`; `optgroup` is `--link` at weight 700 (never `--muted`, which reads as disabled), options are `--text` at 400 and the
  checked option uses the neutral selection. Other browsers keep the native menu and lose nothing.
- **Browser harness:** `agent-ui-mocks/web/src/beat.html` (run `npm run dev` in `agent-ui-mocks/web`) drives the card through approve, deny,
  expire, a failing decision, a short receipt lifetime and an MFA code body, in light and dark (`?theme=dark`).

## Re-pin after any change to a runtime file
Regenerate `agent-run.sha256` with the command in its first line; the command covers the vendored source, stylesheet, tests and branding asset. The mock byte-equality check prevents drift between those copies.
`agent-run.sha256` pins the vendored runtime files (including `Beat.jsx`); the `*.test.jsx` files are lab fixtures, byte-checked by
`test/agent-ui-mocks-vendored.test.mjs`. Regenerate from the meta repo root:

```
cd shared/agent-run && (printf '%s\n' '# sha256 of the files apps copy unchanged into web/src/agent-run/. Re-pin: LC_ALL=C shasum -a 256 $(find . -type f ! -name README.md ! -name agent-run.sha256 | sed '"'"'s#^\./##'"'"' | LC_ALL=C sort) > agent-run.sha256'; shasum -a 256 $(find . -type f ! -name README.md ! -name agent-run.sha256 | sed 's#^\./##' | LC_ALL=C sort)) > agent-run.sha256
```

Keep the first comment line (it carries this command). Meta checks: `node --test test/agent-run-pin.test.mjs test/agent-ui-mocks-vendored.test.mjs`.
The component suites run in `agent-ui-mocks/web` (`npm test`), not in the meta `node --test` glob.
