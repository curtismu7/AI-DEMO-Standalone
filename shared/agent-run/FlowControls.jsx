import { usePrefersReducedMotion } from '../diagram-kit/animation/ArrowAnimation.jsx';

const ReplayIcon = () => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** The controls of the existing reveal hook: it owns the one clock every evidence view shares. */
export default function FlowControls({ playing, held = false, revealed = 0, total = 0, speed = 650, toggle, replay, stepBack, stepForward, setSpeed }) {
  const reduce = usePrefersReducedMotion();
  return <div className="flow-controls" role="toolbar" aria-label="Walk-through" data-testid="flow-controls">
    {!reduce && <button type="button" className="withic" onClick={replay} disabled={!total || held}><ReplayIcon />Replay</button>}
    {!reduce && <button type="button" className="withic" onClick={toggle} disabled={held || !total}>{playing ? 'Pause' : 'Play'}</button>}
    <button type="button" onClick={stepBack} disabled={!revealed} aria-label="Prev hop">Prev</button>
    <button type="button" onClick={stepForward} disabled={revealed >= total || held} aria-label="Next hop" title="Next hop">Next</button>
    {!reduce && <label>Speed <select value={650 / speed} onChange={(event) => setSpeed?.(650 / Number(event.target.value))} aria-label="Playback speed"><option value="0.5">0.5x</option><option value="1">1x</option><option value="2">2x</option></select></label>}
    <span className="flow-controls__count" role="status" aria-live="polite" aria-atomic="true">Hop {revealed} of {total}</span>
  </div>;
}
