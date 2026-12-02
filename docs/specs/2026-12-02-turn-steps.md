# The agent's steps inside its reply

**Status:** draft   **Owner:** Curtis Muir (repo owner). Tier 2: a shared component every agent lab copies.

## Goal
Owner, 2026-12-02: "add the step list inside the agent reply". The approved mock (`docs/final-ui-standard/after-hitl-full-app.html`) lists the run's steps in the agent's turn (Call the tool, Ask policy, Hold), each with who talked to whom, the call and a state word. The shared turn showed only the reply, one call line and the governance line, so the chat did not show what the agent did. This adds the list to the shared agent column; a lab only passes the steps.

## Acceptance criteria (tests in `shared/agent-run/turnSteps.test.jsx`)
1. A turn with `steps` (the run's hops, usually `live.shown`) renders an ordered list `turn-steps` inside the agent's reply, one item `turn-step-<n>` per hop (S1).
2. Each item shows the hop number, its title, "<from> to <to>" with the actor labels from `evidence/lanes.js` (a note hop shows its one actor), the recorded call in compact form when the hop or the call it answers has one, and the verdict as a word chip (done, held, denied...) (S2, S3, S4).
3. The list shows while the agent is working, so it grows with the reveal, and stays after the answer (S5).
4. A turn without `steps`, or with an empty array, renders no list: labs that pass nothing look as before (S6).
5. Secrets in a recorded call stay hidden, as in every call line (S7).
6. A lab with its own `renderTurn` can import `TurnSteps` and get the same list (S2 to S4 render `TurnSteps` on its own, outside the default turn).
7. Layout: no cap on the list (rule J1); long titles and paths wrap inside the column; tokens only; text not below 13px.

Added after the independent review of #872 (2026-12-02; each check failed on main first):

8. A step revealed in the working turn scrolls it into view like a reply does (smart scroll's `autoKey` counts the steps; agent-run.test "a new step in the working turn").
9. Compact is one line in every compact call line: a text request that starts with a request line shows "METHOD path"; any other text shows whole with its whitespace collapsed, cut at 120 characters with "…" (S9, S10). A redacted value in a path reads `<hidden>`, not `%3Chidden%3E` (S13).
10. An answer hop reads "Answer to step N · status", never as a second call (S11). A step with no verdict yet shows no verdict word (S12). The step list is `aria-live="off"`: the turn list announces the reply, not each step (S14).
11. A finished turn keeps the hops it ended with; only the working turn takes the live reveal (README and the AgentColumn header comment).
12. A Basic credential is hidden whatever the case of "Basic", padded or not (callFixes B10c; from the review of hitl-mfa-lab-LAB #99).
13. Compact text drops transport headers (`traceparent`, `content-type`...) and reads a request line with a note after it ("POST /consent/respond (mock)") as method and path (S15; seen in hitl-mfa-lab-LAB after #874, where `traceparent` spilled into the step's call line).

## Unhappy paths
Hops with no title (the kind is shown), unknown actor ids (shown as given), a hop with no recorded call (no call line), verdicts the table does not know (shown as the raw word), very long paths, many steps.

## Out of scope
Selecting a step from the chat (the evidence column keeps that). Changing `ToolCallLine`, the governance line or any lab. HITL picks it up in its own re-vendor (hitl-mfa-lab-LAB #100).

## Verification plan
Tests fail first against main, then pass; the mock harness suite, the meta tests and the byte-for-byte mock copy check; a browser check of the mock harness and of HITL (Mock only) at 1600, 1280, 900, 768 and 375, light and dark, screenshots inspected. Merge only on the owner's word.
