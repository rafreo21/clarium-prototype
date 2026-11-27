import { panel } from '../copy.js';

const ROWS = ['intent', 'context', 'guidance', 'action', 'escalation', 'checks', 'feedback'];

// Logic trace (build spec section 7): one card per assistant reply, newest
// first, read straight from the trace the chat rules built for that reply.
// Only shown while the demo panel is open.
export default function TraceColumn({ messages }) {
  const replies = messages.filter((m) => m.kind === 'assistant').reverse();
  return (
    <aside className="trace-col" aria-label={panel.traceTitle}>
      <h2 className="trace-title">{panel.traceTitle}</h2>
      {replies.length === 0 && <p className="panel-note">{panel.traceEmpty}</p>}
      {replies.map((m, i) => (
        <article key={m.id} className={`trace-card${i === 0 ? ' is-latest' : ''}`} data-reply={m.replyId}>
          <p className="trace-reply">{m.replyId}</p>
          <dl>
            {ROWS.map((k) => {
              const v = k === 'feedback' ? m.trace.feedback || panel.traceNoFeedback : m.trace[k];
              return (
                <div key={k} className={`trace-row trace-${k}`}>
                  <dt>{panel.trace[k]}:</dt>
                  <dd>{v}</dd>
                </div>
              );
            })}
          </dl>
        </article>
      ))}
    </aside>
  );
}
