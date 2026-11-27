import { useEffect, useRef, useState } from 'react';
import { buttonLabel } from '../useChat.js';
import { decline, feedback as fbCopy, settings, thinking as thinkingCopy, trust, ui } from '../copy.js';
import { eur } from '../format.js';
import { CloseIcon } from './Icons.jsx';
import { cssMs, StreamText, ThinkingLine, useOpened } from './Motion.jsx';

// Screen 8: the chat, as a bottom sheet over the decline screen.
// Quick-reply buttons are always visible; typing is optional.
export default function ChatSheet({ data, chat, onClose, onTalk }) {
  const [draft, setDraft] = useState('');
  const listRef = useRef(null);
  const headingRef = useRef(null);
  const sheetRef = useRef(null);
  const opened = useOpened(sheetRef);
  const [closing, setClosing] = useState(false);
  const open = opened && !closing;
  // Panel reveal: slide down and fade, then close.
  const close = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(onClose, cssMs('--panel-close-dur', 250));
  };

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
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e) => {
    e.preventDefault();
    chat.send(draft);
    setDraft('');
  };

  return (
    <div className="sheet-layer" data-open={open ? 'true' : 'false'}>
      <div className="sheet-backdrop" onClick={close} aria-hidden="true" />
      <section
        ref={sheetRef}
        className="sheet t-panel-slide"
        data-open={open ? 'true' : 'false'}
        role="dialog"
        aria-modal="true"
        aria-labelledby="chat-title"
      >
        <header className="sheet-header">
          <h2 id="chat-title" className="sheet-title" tabIndex={-1} ref={headingRef}>
            {settings.assistant}
          </h2>
          <button type="button" className="btn-link" onClick={onTalk}>
            {decline.talk}
          </button>
          <button type="button" className="icon-button" onClick={close} aria-label={ui.close}>
            <CloseIcon />
          </button>
        </header>

        <div className="chat-list" ref={listRef} aria-live="polite">
          {chat.messages.map((m) => (
            <Message key={m.id} m={m} data={data} onFeedback={chat.feedback} onTag={chat.feedbackTag} />
          ))}
          {chat.thinking && (
            <p className="chat-thinking" role="status">
              <ThinkingLine text={thinkingCopy[chat.thinking]} longest={longestThinking} />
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

const longestThinking = Object.values(thinkingCopy).reduce((a, b) => (b.length > a.length ? b : a), '');

// Accordion expand (21): a card the assistant shows (the pending payment, the
// overdraft details) opens in place, so the cost is one tap away.
function Unfold({ children }) {
  const ref = useRef(null);
  const open = useOpened(ref);
  return (
    <div ref={ref} className="t-acc unfold" data-open={open ? 'true' : 'false'}>
      <div className="t-acc-panel">
        <div className="t-acc-panel-inner">{children}</div>
      </div>
    </div>
  );
}

function Message({ m, data, onFeedback, onTag }) {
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
      <Unfold>
      <div className="chat-card">
        <span>{p.merchant}</span>
        <span className="chat-card-value">{eur(p.amount)}</span>
        <span className="chat-card-note">{ui.pending}</span>
      </div>
      </Unfold>
    );
  }
  if (m.kind === 'overdraft') {
    const o = data.overdraft;
    return (
      <Unfold>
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
          <dt>{ui.overdraftExample}</dt>
          <dd>{o.cost_example}</dd>
        </div>
      </dl>
      </Unfold>
    );
  }
  // opening and assistant replies
  return (
    <div className="bubble bubble-ai" data-reply={m.replyId}>
      {m.replyId === 'C6' ? (
        <span className="safety-label">{trust.safetyLabel}</span>
      ) : (
        <span className="visually-hidden">{settings.assistant}: </span>
      )}
      {m.kind === 'assistant' ? <StreamText text={m.text} /> : <p>{m.text}</p>}
      {m.kind === 'assistant' && (
        <div className="feedback">
          {m.feedback === 'no' && !m.feedbackTag ? (
            <div className="feedback-why" role="group" aria-labelledby={`why-${m.id}`}>
              <span id={`why-${m.id}`}>{fbCopy.whatWrong}</span>
              {Object.values(fbCopy.tags).map((tag, i) => (
                <span key={tag} className="feedback-tag">
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <button type="button" className="btn-link" onClick={() => onTag(m.id, tag)}>
                    {tag}
                  </button>
                </span>
              ))}
            </div>
          ) : m.feedback ? (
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
