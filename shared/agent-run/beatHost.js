import { createContext } from "react";

// Criterion 25 (final UI standard): Start over answers a held call with the lab's Deny before it clears. AgentColumn provides
// this around its docked beat; a shared Beat with an onDeny registers its own deny here, so Start over's deny runs through the
// card (its lock, its "Try again" on failure). Resolves true when the deny was accepted, false when it failed.
export const BeatHost = createContext(null);
