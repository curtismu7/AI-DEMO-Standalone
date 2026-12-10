# Standard startup greeting contract

**Status:** scoped canonical reconciliation in progress; complete validation and publication pending  **Owner:** curtismu7

## Contract
An agent's empty chat and Reset display exactly **“Welcome to Ping Air Agent, how can I help?”**. This is a visible empty state, not a transcript message, an API request or a fabricated result. Existing task-specific explanations, prompt actions and actual run outcomes remain unchanged.

The shared `STARTUP_GREETING` is the one source of the exact words. An omitted or object-based AgentColumn starter uses it; in Agent + Evidence its explanatory `blurb` stays below. A custom starter node owns its heading and actions and carries the same greeting. `starter.greeting === false` is reserved for a fixed test fixture or a genuinely different agent, not an application-specific alternative launch greeting.

Console presents the compact greeting in Chat and keeps the longer explanation for Agent + Evidence. Its composer and Send remain usable at desktop and phone sizes in light and dark. ConsumerStarter supplies the same greeting, retains its suggestions and supports its explicit fixed-fixture opt-out.

## Negative requirements
A restored non-empty conversation hides the greeting and restores only its previously shown turns. Sending the first message replaces the greeting; Reset clears the draft and restores it. Neither action invents an extra message, prompt or network request solely to greet the visitor. Existing resumable approvals, holds, refusal outcomes and vertical packs are not rewritten.

## Reconciliation limits
The canonical branch is based on `6b7291dc`; this contract does not reset current Console/Story, layout or docking work to the earlier isolated startup-greeting base. Consumer phone-panel placement and empty-diagram height are outside this change. mcp-elicitation-LAB is the scoped downstream validation, not a claim that every other lab has already re-vendored or passed acceptance.

## Verification
Component checks cover omitted, title-less, object and custom starters, exact wording, first-turn replacement, Reset and the preserved Details explanation. Browser evidence must include empty/Reset at 1600×1000 and 375×812 in both themes. The full reconciled tests and production build, independent exact-diff approval and both CI stages precede the lab's byte-pinned re-vendor, independent approval, CI and final positive/negative deployment matrices.
