// Reading progress for the same revealed run shown in TopologyView. It never invents a step or an alternate route.
export function runProgress({ hops = [], shown = [], decision = null } = {}) {
  const outcome = String(typeof decision === "string" ? decision : decision?.outcome ?? decision?.decision ?? decision?.status ?? "").toLowerCase();
  const explicitRefusal = ["deny", "refused", "error", "failed"].includes(outcome);
  const explicitPass = ["permit", "allow", "allowed", "ok", "pass", "passed", "complete", "completed", "success"].includes(outcome);
  const seen = new Set(shown.filter(Boolean).map((hop) => hop.n));
  // A completed self-hop that precedes an adapter refusal holds evidence but
  // cannot advance the request-step count beyond the last reached step.
  // A self-hop that itself refused still takes the actual-refusal branch below.
  const terminalShown = explicitRefusal && ![...seen].some((n) => hops.find((hop) => hop.n === n && ["deny", "error"].includes(hop.verdict))) && shown.at(-1)?.from === shown.at(-1)?.to
    ? shown.filter((hop) => hop?.from !== hop?.to) : shown;
  const latest = terminalShown.at(-1)?.n;
  const steps = hops.filter((hop) => hop && hop.from !== hop.to && hop.verdict !== "skip");
  const completedSteps = steps.filter((hop) => !["pending", "running"].includes(hop.verdict));
  // Transient revealed records still describe the current operation and its position.
  const position = latest == null ? 1 : Math.max(1, (() => {
    const at = steps.findIndex((hop) => hop.n === latest);
    return at < 0 ? steps.reduce((count, hop) => count + (hop.n < latest ? 1 : 0), 0) + 1 : at + 1;
  })());
  // A refusal can sit on a self-hop (a policy check), which is not a step of its own but still stops the run.
  const refusedHop = hops.find((hop) => hop && hop.verdict !== "skip" && seen.has(hop.n) && (hop.verdict === "deny" || hop.verdict === "error"));
  // An adapter's overall decision wins: a tester can deliberately record a refused call and still pass.
  // Adapters that do not supply one retain the original hop-derived fallback.
  const refused = explicitRefusal || (!explicitPass && Boolean(refusedHop));
  // A terminal count cannot include records the run never reached. A self-only refusal is still step 1 of 1.
  const terminalHop = refusedHop || (explicitRefusal ? steps.find((hop) => hop.n === latest) || completedSteps.at(-1) : null);
  const total = refused ? Math.max(1, completedSteps.filter((hop) => hop.n <= terminalHop?.n).length) : completedSteps.length;
  const refusalPosition = refusedHop ? total : position;
  const nextHop = steps[latest == null ? 0 : Math.min(position, steps.length - 1)];
  const currentHop = refusedHop || (nextHop && !seen.has(nextHop.n) ? nextHop : steps[position - 1]);
  const held = !refused && !explicitPass && seen.has(currentHop?.n) && ["held", "obligation"].includes(currentHop?.verdict);
  const waitingLabel = currentHop?.verdict === "obligation" ? "Waiting for you" : "Waiting for approval";
  const complete = steps.every((hop) => seen.has(hop.n)) && completedSteps.length === steps.length && !refused && !held;
  const state = refused ? "refused" : held ? "held" : complete ? "complete" : "running";
  const status = refused ? `Run stopped at step ${refusalPosition} of ${total}` : complete ? `Run complete · ${completedSteps.length} of ${completedSteps.length} steps` : `Step ${position} of ${steps.length}`;
  const stateLabel = refused ? "Refused" : held ? waitingLabel : complete ? "Complete" : position < steps.length ? `Up next · step ${position + 1}` : "In progress";
  const accessible = `${status} · ${refused ? "Refused" : held ? waitingLabel : complete ? "Complete" : position < steps.length ? `Up next: ${steps[position]?.title || `step ${position + 1}`}` : "In progress"}`;
  return { state, status, stateLabel, accessible, complete, operation: currentHop?.title || "", outcome: explicitRefusal ? "DENY" : explicitPass ? "PERMIT" : "", position, total: complete ? completedSteps.length : steps.length };
}
