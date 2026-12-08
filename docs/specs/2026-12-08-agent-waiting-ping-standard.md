# Dancing Ping waiting mark for every new agent

**Status:** agreed 2026-12-08 (owner) **Owner:** curtismu7 **Tier:** 2

## Goal

Every new agent chat uses the dancing official Ping mark while it waits on the model or its run. This change puts the existing criterion 21 rule in the new-agent entry points and makes it a checked requirement of both shared chat kits.

## Scope

- New or forked agents use `shared/agent-run/AgentColumn` or `shared/chat-agent/ChatPanel`, both of which already render `PingSpinner`.
- Vendor the complete kit and its `branding/ping-logo.png`, with the kit pin test; a new agent never substitutes a generic loader.
- Existing labs are handled by their normal re-vendor or conversion PR, not a fleet-wide rewrite in this change.

## Acceptance criteria

1. `shared/agent-run/AgentColumn.jsx` renders `PingSpinner` in an LLM-pending turn, and `shared/chat-agent/ChatPanel.jsx` does the same for a pending send.
2. The shared spinner loads `branding/ping-logo.png`, keeps its visible accessible status, dances through `ping-spinner.css`, and stays visible but still under reduced motion.
3. The builder handoff, UI-standard start page, adoption guide and chat-agent procedure all name this rule and the required logo.
4. A conformance test fails if either shared kit loses its spinner, logo, dance keyframes or reduced-motion fallback.
5. The test passes on the committed shared kits; no waiting-state runtime code changes are needed.

## Unhappy paths

- **Logo absent:** the kit hides a broken image, but that is not compliance: build checks and the browser proof confirm the actual mark.
- **Relative logo URL falls through to Shelf HTML:** the MCP Elicitation lab-proxy prefix route forwards `/mcp-elicitation-lab/branding/ping-logo.png` to the lab, with a static regression check and an image/PNG browser check.
- **Reduced motion:** the official mark stays visible without animation.
- **Custom wait UI:** a new agent vendors a shared kit instead of making its own placeholder or circular loader.
- **Reply, hold or Start over:** the lab clears the pending state; waiting animation does not remain over a completed reply or docked decision.

## Out of scope

- Re-vendoring or rewriting existing labs, merging this standard, or deploying any lab.
- Changing the existing spinner artwork, labels, animation or shared component API.
