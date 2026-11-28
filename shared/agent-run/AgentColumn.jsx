import { useEffect, useRef, useState } from "react";
import { Tag } from "../evidence/Tag";
import PingSpinner from "./PingSpinner";

// The agent column of the standard agent-run page: header, starter or chat turns, a footer (chips), and the composer. It is presentational and
// slot-based so a lab keeps everything its own column had: it passes what its engine produced and its own pieces, nothing here decides anything.
//
//   agent      { initials, name, actingFor }        header line "<name> acting for <actingFor>"
//   status     "idle"|"ready"|"running"|"waiting"|"held"|"handoff"|"done"|"refused"   the tag in the header (a word, never colour alone)
//   starter    node, or { title, blurb }            shown until the first turn
//   turns      array, and renderTurn(turn) => <li>  the lab's own turn (its replies, hand-off cards, notes); default: one You / AI exchange
//              default turn fields: { id, you, who, text, outcome, working, workingNode, extra }
//   scrollKey  anything that changes when the newest turn changes: the column keeps the newest turn in view inside its own scroller
//   chips      { label, items: [{ id, text, onPick, pressed }] }   the "What to type" chips, or use cases (runner)
//   foot       node                                  the lab's own footer (replaces chips), e.g. prompts grouped by "Runs here" / "Opens its own app"
//   composer   { kind: "chat", onSubmit(text), running, maxLength, placeholder }          free text + Send (uncontrolled; Enter or Send)
//              { kind: "chat", value, onChange, onSubmit(), running, placeholder }       controlled
//              { kind: "run", onSubmit(), running, disabled, label }                      one Run button (testers and runners with no prompt)
//   Every chat composer also has (owner 2026-11-28, "all agents"):
//     - Up / Down arrow in the input walks the prompts the visitor used before (history = composer.history, else the turns' you / said); Down past the newest
//       restores the half-typed draft. Typing leaves the walk. No modifier keys.
//     - composer.suggestions { label, items: [{ id, text }] }: a drop-down of the possible prompts for the use case just selected; choosing one fills the input
//       (it does not send), so the visitor can edit it, then Enter.
//   While the agent works (a turn with working: true) the dancing Ping mark shows in the turn (the lab can pass workingNode to change it).
const STATUS = {
  idle: ["info", "Ready"], ready: ["info", "Ready"], running: ["info", "Running"], waiting: ["warn", "Waiting for you"], held: ["warn", "Waiting for approval"],
  handoff: ["info", "Ready to hand off"], done: ["ok", "Done"], refused: ["bad", "Refused"],
};
const OUTCOME = { PERMIT: "ok", DENY: "bad", HOLD: "warn" };

function DefaultTurn({ t }) {
  return (
    <li className="turn" data-testid="turn">
      <div className="turn__you">
        <span className="avatar" aria-hidden="true">You</span>
        <p className="turn__said">{t.you}</p>
      </div>
      <div className="turn__agent">
        <span className="avatar avatar--agent" aria-hidden="true">AI</span>
        <div className="turn__body">
          {t.working ? (t.workingNode || <PingSpinner size={44} label="Working on it…" />) : (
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
  );
}

function Composer({ agent, composer, turns }) {
  const [own, setOwn] = useState("");
  const [pos, setPos] = useState(null); // null: a fresh draft; a number: the prompt from history being shown
  const draft = useRef("");
  const input = useRef(null);
  if (composer.kind === "run") {
    return (
      <button type="button" className="primary agentcol__run" disabled={composer.running || composer.disabled} onClick={composer.onSubmit} data-testid="composer-run">
        {composer.running ? "Running…" : composer.label || "Run"}
      </button>
    );
  }
  const controlled = composer.value !== undefined;
  const text = controlled ? composer.value : own;
  const setText = (v) => (controlled ? composer.onChange(v) : setOwn(v));
  const blocked = composer.running || !String(text).trim();
  // The prompts used before, oldest first, with repeats in a row dropped.
  const history = (composer.history || turns.map((t) => t.you ?? t.said)).filter((x) => typeof x === "string" && x.trim()).filter((x, i, a) => x !== a[i - 1]);
  const submit = (e) => {
    e.preventDefault();
    if (blocked) return;
    setPos(null);
    if (controlled) composer.onSubmit(); else { composer.onSubmit(text); setOwn(""); }
  };
  const keys = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.nativeEvent?.isComposing) return;
    if (e.key === "ArrowUp" && history.length) {
      e.preventDefault();
      const next = pos == null ? history.length - 1 : Math.max(0, pos - 1);
      if (pos == null) draft.current = text;
      setPos(next); setText(history[next]);
    } else if (e.key === "ArrowDown" && pos != null) {
      e.preventDefault();
      if (pos >= history.length - 1) { setPos(null); setText(draft.current); } else { setPos(pos + 1); setText(history[pos + 1]); }
    }
  };
  const sug = composer.suggestions;
  return (
    <>
      {sug && sug.items && sug.items.length > 0 && (
        <select className="agentcol__suggest" aria-label={sug.label || "Possible prompts for this use case"} value="" data-testid="prompt-suggestions"
          onChange={(e) => { const hit = sug.items.find((i) => String(i.id) === e.target.value); if (hit) { setPos(null); setText(hit.text); input.current && input.current.focus(); } }}>
          <option value="" disabled>{sug.label || "Possible prompts for this use case"}</option>
          {sug.items.map((i) => <option key={i.id} value={i.id}>{i.text}</option>)}
        </select>
      )}
      <form className="composer" onSubmit={submit}>
        <label className="sr-only" htmlFor="composer-input">Message the agent</label>
        <input id="composer-input" ref={input} type="text" value={text} maxLength={composer.maxLength} autoComplete="off" data-testid="composer-input"
          onChange={(e) => { setPos(null); setText(e.target.value); }} onKeyDown={keys} placeholder={composer.placeholder} />
        <button type="submit" className="primary" aria-disabled={blocked ? "true" : undefined} data-testid="composer-send">{composer.running ? "Running…" : "Send"}</button>
      </form>
    </>
  );
}

export default function AgentColumn({ agent, status = "ready", starter, turns = [], renderTurn, scrollKey, chips, foot, composer }) {
  const [state, label] = STATUS[status] || STATUS.ready;
  const endRef = useRef(null);
  // Keep the newest turn in view inside the column's own scroller (never scrollIntoView, which would also scroll the page).
  useEffect(() => {
    const box = endRef.current && endRef.current.parentElement;
    const last = box && box.querySelector(".turn:last-child");
    if (!box || !last || box.scrollHeight <= box.clientHeight) return;
    box.scrollTop = Math.max(0, last.offsetTop - box.offsetTop - 8);
  }, [turns.length, scrollKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const start = starter && !turns.length;
  return (
    <section className="agentcol" aria-label="Agent" data-testid="agent-column" data-talking={turns.length ? "true" : undefined}>
      <header className="agentcol__head">
        <span className="avatar avatar--agent" aria-hidden="true">{agent.initials || "AI"}</span>
        <p className="agentcol__who"><b>{agent.name}</b>{agent.actingFor ? <> acting for {agent.actingFor}</> : null}</p>
        <Tag state={state} testId="agent-status">{label}</Tag>
      </header>
      <div className="agentcol__scroll">
        {start ? (
          starter && starter.title ? (
            <div className="starters" data-testid="starters">
              <span className="avatar avatar--agent avatar--big" aria-hidden="true">{agent.initials || "AI"}</span>
              <h2 className="starters__title"><span className="step-num" aria-hidden="true">1</span>{starter.title}</h2>
              <p className="ev-muted">{starter.blurb}</p>
            </div>
          ) : starter
        ) : (
          <ol className="turns" aria-label="Conversation" data-testid="turns">
            {turns.map((t) => (renderTurn ? renderTurn(t) : <DefaultTurn key={t.id} t={t} />))}
          </ol>
        )}
        <div ref={endRef} />
      </div>
      {foot ? <div className="agentcol__foot">{foot}</div> : chips && chips.items.length > 0 && (
        <div className="agentcol__foot">
          <p className="kicker">{chips.label}</p>
          <ul className="wtt__list" aria-label={chips.label} data-testid="wtt">
            {chips.items.map((c) => (
              <li key={c.id}><button type="button" className="wtt__chip" aria-pressed={c.pressed ? "true" : undefined} onClick={c.onPick}>{c.text}</button></li>
            ))}
          </ul>
        </div>
      )}
      {composer && <div className="agentcol__compose"><Composer agent={agent} composer={composer} turns={turns} /></div>}
    </section>
  );
}
