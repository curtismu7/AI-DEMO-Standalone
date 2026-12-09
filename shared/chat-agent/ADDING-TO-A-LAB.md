# Adding the chat agent to a lab (rule 31): the procedure

For an agent adding the chat to a lab, or re-vendoring it in a sweep. Read `README.md` (the contract)
first; this file is the procedure and the mistakes. Not vendored, not pinned.

## 0. Before you start
- One writer per repo: check `STANDALONE-COORDINATION.md`, open PRs and `git worktree list`. Work in a
  worktree with a UNIQUE basename (global rule 11; the Air names its copy after the basename).
- GitHub account `curtismu7`; no AI attribution anywhere; heavy runs on the Air when it is available;
  capture real exit codes.
- The lab decides: does the chat drive an EXISTING button/flow (recommended — same-result-as-the-button
  is the core test), or does it expose something new? Never let the chat bypass the lab's own checks.

## 1. Write the lab's half FIRST (the interpreter is the lab's voice)
The canonical files are generic; the lab's `chatMock.js` is where the lab lives. Walk the lab's page and
list what a presenter would say, then map each phrase to an EXISTING action:
- one entry per alias class: issuer/product names, surface/tab names, fault names, lanes;
- the interpreter returns `{ ...plan }` and the turn runs the SAME code path the button runs (call the
  same server function, not a copy);
- the reply quotes the lab's own output (verdict, stage, log line) and keeps the lab's evidence labels;
- unknown input answers helpfully with the valid ids (never a 500), `help` lists the phrasings;
- a message over 2000 chars is `400 bad_message` (shared `AGENT_LIMITS`).

## 2. Vendor
From `origin/main`, never from a branch checkout: `git show origin/main:shared/chat-agent/<file>` into
the lab paths from README "Files" (`web/src/chat-agent/*` including `PingSpinner.jsx`, `ping-spinner.css`
and `branding/ping-logo.png`, `server/src/chatAgent.js`, the pin). Then:
- copy `branding/ping-logo.png` to the lab's `web/public/branding/ping-logo.png` as well: the spinner
  loads it from that URL and hides the image when it is missing (a busy row with no mark);
- `shasum -a 256` the vendored files and write the pin in the lab (`chat-agent.sha256` beside them), or
  copy the canonical pin and check `shasum -c` passes in the web folder;
- the lab's pin test: hash each vendored file, compare to the pin (`assert.deepEqual(problems, [])`);
  copy the shape from the lab's other pin tests (top-menu, run-observability).
- **Re-vendoring a lab that already has the chat (2026-12-06, the dancing Ping mark):** the kit gained
  `PingSpinner.jsx`, `ping-spinner.css` and a `branding/` folder. A lab's existing `chat-agent.pin.test.js`
  that hard-codes the file list (`["ChatPanel.jsx","chat-agent.css","chat-agent.test.jsx"]`) and the
  folder listing goes red until you add them; update it in the same PR. Also add a check that
  `web/public/branding/ping-logo.png` exists (jsdom never loads images, so no render test catches a
  missing logo), and run the vendored `chat-agent.test.jsx` in the lab.
- **New agents must use the dancing Ping mark while waiting on the model (owner 2026-12-08).** Keep the kit's `PingSpinner` in `ChatPanel` and its reduced-motion fallback; never replace it with a generic loader or text-only "Thinking…". The logo is required, not optional. Contract and checks: `docs/specs/2026-12-08-agent-waiting-ping-standard.md`.
- **Dependency:** the lab's `server/package.json` gains `@anthropic-ai/sdk` (only there; the web
  workspace does not need it). `npm install`, commit the lock.

## 3. Routes (~40 lines, the lab's API style)
Mount `POST /api/chat` and `GET /api/chat/meta` (see README "The contract"). Mode split first: Mock →
the interpreter (no model); Real → `chatAgent.turn` with the lab's `runTool`, `envPrefix`, `system`
prompt, and the netguard model-host allowance released in `finally`. Errors as `{error, message}` JSON.

## 4. Real key hygiene (owner-only credential)
`<PREFIX>_ANTHROPIC_API_KEY` and `<PREFIX>_AGENT_MODEL` go in the lab's `.env` (gitignored,
`.dockerignore`d) and `.env.example` (both empty). The key is read once per turn into the SDK, never
returned by any route, never logged, never in a trace. `/api/chat/meta` returns `configured: false` and
the how-to, never the key. A credential created here goes in the owner's Bitwarden (global rule 14).

## 5. Tests and proof (evidence before claims)
- Mock offline: netguard attempts stay 0 across chat turns (the test that bites).
- Same-result-as-the-button: for the same input, the chat's run and the page's call return the same
  verdict/stage/label (deep-equal on those fields).
- Refusal quoting: a measured/docs text keeps its label; a lab-wording text says lab wording.
- Unknown input, `help`, 400 long/empty, 503 without key (message names the variable), meta never
  carrying the key, hostile text rendered inert.
- Pin test; the vendored file untouched (`git diff origin/main --stat` shows only intended files).
- Real browser: turn types (accepted, refusal, help, unknown), the key-missing note in Real, at 1280
  and 375, light and dark — READ the screenshots.
- Real end-to-end with a key is owner-run (in-process fake SDK for the shared tests; a loopback fake if
  the lab needs one).

## 6. Mistakes already made (do not repeat)
- A chat "Send" button with the page-primary class: the page then has two primaries (the one-primary
  test fails). The chat's send is a plain button.
- A meta fetch that throws when the lab's fetch mock does not know the route: the panel must survive
  `/api/chat/meta` failing (meta is optional).
- `meta.agent.configured` read without a guard: a `{}` meta crashes the panel.
- An interpreter that re-implements the flow instead of calling it: the chat and the button then
  disagree, and the disagreement is invisible.
- The SDK added to the web workspace: only the server needs it.
- Forgetting that "from another issuer"-style corrupts need an expected identity even when the user
  names no issuer (default it; test it).
