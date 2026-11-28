import { Tag } from "../evidence/Tag";

// The agent column of the standard agent-run page: header, starter or chat turns, "What to type" chips, composer.
// Presentational: the lab passes what its engine produced; nothing here decides anything.
//
//   agent      { initials, name, actingFor }                       header line "<name> acting for <actingFor>"
//   status     "ready" | "running" | "held" | "done"               the tag in the header
//   starter    { title, blurb }                                    shown until the first turn
//   turns      [{ id, you, who, text, outcome, working, extra }]   outcome "PERMIT" | "DENY" | "HOLD"; working = node shown while it runs
//                                                                  (the lab passes its PingSpinner); extra = node under the reply (an approval card)
//   chips      { label, items: [{ id, text, onPick }] }            the "What to type" chips (chat) or the use-case chips (runner)
//   composer   { kind: "chat", value, onChange, onSubmit, running, placeholder }   free text + Send (agents that take a prompt)
//              { kind: "run",  onSubmit, running, label }                        one Run button (testers and runners with no prompt)
const STATUS = { ready: ["info", "Ready"], running: ["info", "Running"], held: ["warn", "Waiting for approval"], done: ["ok", "Done"] };
const OUTCOME = { PERMIT: "ok", DENY: "bad", HOLD: "warn" };

export default function AgentColumn({ agent, status = "ready", starter, turns = [], chips, composer }) {
  const [state, label] = STATUS[status] || STATUS.ready;
  return (
    <section className="agentcol" aria-label="Agent" data-testid="agent-column" data-talking={turns.length ? "" : undefined}>
      <header className="agentcol__head">
        <span className="avatar avatar--agent" aria-hidden="true">{agent.initials}</span>
        <p className="agentcol__who"><b>{agent.name}</b>{agent.actingFor ? <> acting for {agent.actingFor}</> : null}</p>
        <Tag state={state} data-testid="agent-status">{label}</Tag>
      </header>
      <div className="agentcol__scroll">
        {turns.length === 0 && starter ? (
          <div className="starters" data-testid="starters">
            <span className="avatar avatar--agent avatar--big" aria-hidden="true">{agent.initials}</span>
            <h2 className="starters__title"><span className="step-num" aria-hidden="true">1</span>{starter.title}</h2>
            <p className="ev-muted">{starter.blurb}</p>
          </div>
        ) : (
          <ol className="turns" aria-label="Conversation" data-testid="turns">
            {turns.map((t) => (
              <li className="turn" key={t.id}>
                <div className="turn__you">
                  <span className="avatar" aria-hidden="true">You</span>
                  <p className="turn__said">{t.you}</p>
                </div>
                <div className="turn__agent">
                  <span className="avatar avatar--agent" aria-hidden="true">AI</span>
                  <div className="turn__body">
                    {t.working ? (t.workingNode || <p className="ev-muted">Working on it…</p>) : (
                      <div className="turn__answer" data-testid="turn-answer">
                        {t.who && <p className="turn__who kicker">{t.who}</p>}
                        <p data-testid="turn-answer-text">{t.text}</p>
                        {t.outcome && <span><Tag state={OUTCOME[t.outcome] || "info"}>{t.outcome}</Tag></span>}
                      </div>
                    )}
                    {t.extra}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
      {chips && chips.items.length > 0 && (
        <div className="agentcol__foot">
          <p className="kicker">{chips.label}</p>
          <ul className="wtt__list" aria-label={chips.label} data-testid="wtt">
            {chips.items.map((c) => (
              <li key={c.id}><button type="button" className="wtt__chip" aria-pressed={c.pressed ? "true" : undefined} onClick={c.onPick}>{c.text}</button></li>
            ))}
          </ul>
        </div>
      )}
      {composer && (
        <div className="agentcol__compose">
          {composer.kind === "run" ? (
            <button type="button" className="primary agentcol__run" disabled={composer.running || composer.disabled} onClick={composer.onSubmit}>
              {composer.running ? "Running…" : composer.label || "Run"}
            </button>
          ) : (
            <form className="composer" onSubmit={(e) => { e.preventDefault(); composer.onSubmit(); }}>
              <input type="text" value={composer.value} onChange={(e) => composer.onChange(e.target.value)} placeholder={composer.placeholder} aria-label={`Message ${agent.name}`} />
              <button type="submit" className="primary" disabled={composer.running}>{composer.running ? "Running…" : "Send"}</button>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
