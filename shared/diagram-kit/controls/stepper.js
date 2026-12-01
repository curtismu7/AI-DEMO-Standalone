// Shared diagram walkthrough state. The hook owns timers; this reducer is synchronous.
export const SPEEDS = [
  { id: 0.5, label: "0.5x", ms: 2400 },
  { id: 1, label: "1x", ms: 1200 },
  { id: 2, label: "2x", ms: 600 },
];
export const DEFAULT_SPEED = 1;
export const speedMs = (factor) => (SPEEDS.find((s) => s.id === Number(factor)) || SPEEDS[1]).ms;
export const initial = (total) => ({ total, step: -1, paused: false, speed: DEFAULT_SPEED });
export const counterText = ({ total, step, extra }) => {
  if (extra != null) return `Step ${extra}, not in this run`;
  return `Step ${Math.max(0, step + 1)} of ${total}`;
};

export function reduce(s, action) {
  const last = s.total - 1;
  switch (action.type) {
    case "simulate": { const total = action.total ?? s.total; return total < 1 ? s : { ...s, total, step: 0, paused: false }; }
    case "tick":
      if (s.step < 0 || s.paused) return s;
      return s.step >= last ? { ...s, paused: true } : { ...s, step: s.step + 1 };
    case "pause": return s.step < 0 ? s : { ...s, paused: true };
    case "resume": return s.step < 0 ? s : { ...s, step: s.step >= last ? 0 : s.step, paused: false };
    case "next": return s.step < 0 ? s : { ...s, step: Math.min(s.step + 1, last) };
    case "prev": return s.step < 0 ? s : { ...s, step: Math.max(s.step - 1, 0) };
    case "goto": return s.total < 1 ? s : { ...s, step: Math.max(0, Math.min(action.step, last)), paused: true };
    case "speed": return SPEEDS.some((x) => x.id === Number(action.speed)) ? { ...s, speed: Number(action.speed) } : s;
    case "stop": return { ...s, step: -1, paused: false };
    case "total": return { ...initial(action.total), speed: s.speed };
    default: return s;
  }
}
