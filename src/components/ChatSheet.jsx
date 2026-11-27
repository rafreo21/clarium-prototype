import { useEffect, useRef, useState } from 'react';
import { buttonLabel } from '../useChat.js';
import { decline, feedback as fbCopy, settings, thinking as thinkingCopy, ui } from '../copy.js';
import { eur } from '../format.js';
import { CloseIcon } from './Icons.jsx';

// Screen 8: the chat, as a bottom sheet over the decline screen.
// Quick-reply buttons are always visible; typing is optional.
export default function ChatSheet({ data, chat, onClose, onTalk }) {
  const [draft, setDraft] = useState('');
  const listRef = useRef(null);
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // Keep the newest message in view.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.messages.length, chat.thinking]);

  // Escape closes the sheet.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = (e) => {
    e.preventDefault();
    chat.send(draft);
    setDraft('');
  };

  return (
    <div className="sheet-layer">
      <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="chat-title">
        <header className="sheet-header">
          <h2 id="chat-title" className="sheet-title" tabIndex={-1} ref={headingRef}>
            {settings.assistant}
          </h2>
          <button type="button" className="btn-link" onClick={onTalk}>
            {decline.talk}
          </button>
          <button type="button" className="icon-button" onClick={onClose} aria-label={ui.close}>
            <CloseIcon />
          </button>
        </header>

        <div className="chat-list" ref={listRef} aria-live="polite">
          {chat.messages.map((m) => (
            <Message key={m.id} m={m} data={data} onFeedback={chat.feedback} />
          ))}
          {chat.thinking && (
            <p className="chat-thinking" role="status">
              {thinkingCopy[chat.thinking]}
            </p>
          )}
        </div>

        <div className="chat-footer">
          <div className="quick" role="group" aria-label={settings.assistant}>
            {chat.quick.map((id) => (
              <button key={id} type="button" className="chip" onClick={() => chat.button(id)} disabled={chat.busy}>
                {buttonLabel(id, data)}
              </button>
            ))}
          </div>
          <form className="chat-input" onSubmit={submit}>
            <label htmlFor="chat-text" className="visually-hidden">
              {ui.messageLabel}
            </label>
            <input
              id="chat-text"
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={ui.messageLabel}
              autoComplete="off"
            />
            <button type="submit" className="btn btn-primary btn-send" disabled={!draft.trim() || chat.busy}>
              {ui.send}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

function Message({ m, data, onFeedback }) {
  if (m.kind === 'user') {
    return (
      <div className="bubble bubble-user">
        <span className="visually-hidden">{ui.you}: </span>
        {m.text}
      </div>
    );
  }
  if (m.kind === 'pending') {
    const p = data.current.pending[0];
    return (
      <div className="chat-card">
        <span>{p.merchant}</span>
        <span className="chat-card-value">{eur(p.amount)}</span>
        <span className="chat-card-note">{ui.pending}</span>
      </div>
    );
  }
  if (m.kind === 'overdraft') {
    const o = data.overdraft;
    return (
      <dl className="chat-card chat-card-list">
        <div>
          <dt>{ui.overdraftLimit}</dt>
          <dd>{eur(o.limit)}</dd>
        </div>
        <div>
          <dt>{ui.overdraftRate}</dt>
          <dd>{o.rate_text}</dd>
        </div>
        <div>
          <dt>
            {ui.overdraftExample} <span className="tag">{ui.example}</span>
          </dt>
          <dd>{o.cost_example}</dd>
        </div>
      </dl>
    );
  }
  // opening and assistant replies
  return (
    <div className="bubble bubble-ai" data-reply={m.replyId}>
      <span className="visually-hidden">{settings.assistant}: </span>
      <p>{m.text}</p>
      {m.kind === 'assistant' && (
        <div className="feedback">
          {m.feedback ? (
            <span role="status">{fbCopy.thanks}</span>
          ) : (
            <>
              <span>{fbCopy.ask}</span>
              <button type="button" className="btn-link" onClick={() => onFeedback(m.id, true)}>
                {fbCopy.yes}
              </button>
              <span aria-hidden="true">·</span>
              <button type="button" className="btn-link" onClick={() => onFeedback(m.id, false)}>
                {fbCopy.no}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
