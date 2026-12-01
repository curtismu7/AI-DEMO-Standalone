import { SPEEDS } from "./stepper.js";

/** Presentational: the same props as the promoted lab bar, with the approved Step controls. */
export default function StepperBar({ stepper, live = false, extra = null, onReset = null, reducedMotion = false }) {
  const none = stepper.total < 1;
  const label = !stepper.started ? "Simulate" : stepper.playing ? "Pause" : stepper.atStop ? "Replay" : "Resume";
  return (
    <div className="dk-stepper" data-component="stepper" role="toolbar" aria-label="Walkthrough controls" data-testid="stepper-bar">
      {!reducedMotion && <button type="button" disabled={none} onClick={stepper.toggle} data-testid="step-toggle">{label}</button>}
      <button type="button" disabled={none} onClick={stepper.prev} aria-label="Prev step" data-testid="step-prev">Prev</button>
      <button type="button" disabled={none} onClick={stepper.next} aria-label="Next step" data-testid="step-next">Next</button>
      {!reducedMotion && <div className="dk-stepper__speed" role="group" aria-label="Speed">Speed{" "}
        {SPEEDS.map((s) => <button type="button" key={s.id} onClick={() => stepper.setSpeed(s.id)} aria-pressed={stepper.speed === s.id} data-testid={`step-speed-${s.id}`}>{s.label}</button>)}
      </div>}
      <button type="button" className="dk-stepper__reset" onClick={onReset ?? stepper.reset} data-testid="step-reset"
        title="Stop the walkthrough and put every box back where it started">Reset positions</button>
      {extra}
      <span className="dk-stepper__count" aria-live={live ? "polite" : "off"} aria-atomic="true" data-testid="step-counter">{stepper.counter}</span>
    </div>
  );
}
