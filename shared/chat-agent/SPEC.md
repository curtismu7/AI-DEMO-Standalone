# chat-agent SPEC (Rule 31) — acceptance criteria

**Status:** built   **Owner:** curtismu7

The contract is `README.md`; this file is the checklist a lab's PR is reviewed against. Each criterion is
a runnable check.

## The component (canonical files)
1. `shasum -c chat-agent.sha256` in `shared/chat-agent` passes; a one-byte edit to a vendored copy in a
   lab fails the lab's pin test.
2. `node --test shared/chat-agent/*.test.mjs` passes (the loop, the clipper, the config — SDK faked
   in-process; no key, no network).
3. `chat-agent.test.jsx` passes in a lab that vendors the panel (vitest + Testing Library).

## The lab contract
4. `POST /api/chat {message}` in Mock returns `{mode:'mock', reply, run?}` where `run` (when present)
   deep-equals the page's own result for the same input on `{verdict, stage, messageSource}` (or the
   door's `{status, stage, log}` — whichever the lab's flow produces).
5. Across any number of Mock chat turns, `GET /api/netguard` reports `attempts: 0, ok: true`.
6. A 5000-char message → `400 {error:'bad_message'}`; an empty/whitespace one → `400`; never a 500.
7. Unknown issuer/surface/lane → HTTP 200 with a helpful reply naming the valid ids; no engine call.
8. Real without `<PREFIX>_ANTHROPIC_API_KEY` → `503 {error:'agent_not_configured'}` whose message names
   the variable and says Mock chat works without it; `GET /api/chat/meta` →
   `{agent:{configured:false, model:null, reason}}` and no response anywhere carries the key.
9. Real with a key: the loop runs at most 6 lab-flow calls and 8 model calls per turn; a model error →
   `502 {error:'agent_model_error'}`; the model host is netguard-allowed only for the turn's duration.
10. The web panel: the note matches the CURRENT mode (SIMULATED vs REAL), the key-missing how-to shows
    in Real, hostile text is inert (control/bidi chars escaped), the send is not a page-primary button,
    and the panel survives a failed `/api/chat/meta`. While a send waits on the agent (the model in Real,
    the interpreter in Mock) the agent's row shows the dancing Ping mark (`PingSpinner`, "Working on it…",
    still under reduced motion) instead of text; it goes when the reply lands, and Send stays disabled.

## Honesty
11. A refusal reply quotes the lab's own message and carries its evidence label (docs/measured/…), or
    says "lab wording"; the agent never rewords product text without its label.
12. The chat never claims a check the lab did not run (the reply's steps/run come from the lab's output).

## UI
13. Theme tokens only (rule 30); usable at 375px, light and dark; one primary per page preserved.

## Process
14. `.env.example` lists the two new variables, empty; the README says where the key lives and that Mock
    works without it; a created key goes to the owner's Bitwarden (global rule 14).
