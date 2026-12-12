# A2A display fixes

**For whom:** reviewers and sales engineers reading the long Privilege A2A run. **Scope:** the standard Details → Flow view; lab Settings, answer spacing, Injection composition, and Real token explanation. **Tier:** 2; no live tenant calls.

## Acceptance
- Each of tabs 2 and 3 has one keyboard-operable Settings section, closed by default, containing its existing legal controls; tab 1 is unchanged. Story opens the Settings ancestor only when a bubble targets a control inside it. Shell chrome and Console grouping are unchanged. Injection does not leave empty space when Settings is closed.
- Feedback from the longer run: the original expanded tab settings pushed Send below the fold at 1440x800. A single collapsed disclosure keeps the existing controls mounted and usable without a control hunt.
- Answer text preserves meaningful paragraph, sentence, and list whitespace in Mock and Real. The introduction response and a long multi-part response are browser proof, with a fast short-turn regression too.
- Feedback: spacing vanished in a mock response; paragraphs, lists, and following sentences had run together. There is no office/OOXML milestone in this a2a lab; none is fabricated.
- Details → Flow shares lines for repeated successful routes and keeps a blocked one separate and red, with a distinct outward path even when its title and endpoints match the successful group; the rail keeps every hop. A 31-hop sequence and a same-route success/refusal SVG geometry regression are proof rather than a two-question smoke run. Console has separate active grouping work in the `column-widths` worktree and is not edited here; the overlap is explicit in the PR. Shared source and the mock-app copy stay identical.
- Feedback from the longer run: 20+ runs made the repeated agent → gateway → bedrock route into parallel visual wires. Repeated routes need one readable wire, never one wire per hop.
- In the injection-before-moving-on run, the answer is readable beside its evidence, with no fixed-height Injection gap when closed or opened. Browser proof includes collapsed/expanded Injection at desktop and mobile sizes.
- Feedback: the injection answer was pushed far below its evidence; the section must not reserve most of the chat.
- Real token evidence retains only the server's validated decoded view or a hidden opaque-key mask; safe reported middle-agent tokens are forwarded, and raw/malformed views are ignored. With no reported token, a plain line names the agent-key-only configuration instead of pretending a delegated token was minted. Round-trip and mocked-Real tests run entirely with local stubs.
- Feedback: a safe token could be dropped between the event and adapter, yielding a zero-token display. A configured delegated-token mint already reports itself; the lab does not invent a missing minted-token hop.

## Unhappy paths and out of scope
No animated full-diagram opening on Console; absent minting is not an error or fabricated success. Existing public component APIs remain compatible. No live Real calls, tenant mutation, guardrail toggling, pin changes to labs, or deploys. The canonical shared change merges before any lab re-vendor PR.

## Verification
Fail-first unit/integration tests; full repository gates; source/mirror parity; six-viewport light/dark browser evidence on built Mock plus stubbed Real for marked/token states; isolated `no config found / seeded defaults` Docker proof. Independent review of final diffs; PRs remain unmerged until owner approval.
