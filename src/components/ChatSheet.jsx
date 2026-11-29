import { useEffect, useRef, useState } from 'react';
import { buttonLabel } from '../useChat.js';
import { decline, feedback as fbCopy, fix48, pass46, settings, thinking as thinkingCopy, trust, ui } from '../copy.js';
import { eur } from '../format.js';
import { CloseIcon, LockIcon, Logo } from './Icons.jsx';
import { ConfirmCard, MovedCard, RuleCard } from './ChatMoveCard.jsx';
import { cssMs, StreamText, ThinkingLine, useOpened } from './Motion.jsx';

// Screen 8: the chat, as a bottom sheet over the decline screen.
// Quick-reply buttons are always visible; typing is optional.
// Direction C (decision 45): a header that says who she's talking to (logo,
// name, Talk to us under it), a sender label on every reply (the safety step
// has its own), the chips and the message box on a white dock, the send arrow
// inside the field, and a taller sheet.
export default function ChatSheet({ data, chat, onClose, onTalk, onCard, onUndo, onRule, ruleLimit, scanning }) {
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

  // Keep the newest message in view: also when a card opens or a row is added
  // inside a reply, which changes the height without a new message.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.messages.length, chat.thinking]);
  useEffect(() => {
    const el = listRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => {
      el.scrollTop = el.scrollHeight;
    });
    [...el.children].forEach((c) => ro.observe(c));
    const mo = new MutationObserver(() => {
      ro.disconnect();
      [...el.children].forEach((c) => ro.observe(c));
    });
    mo.observe(el, { childList: true });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, []);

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
          <Logo size={36} className="sheet-avatar" />
          <div className="sheet-who">
            <h2 id="chat-title" className="sheet-title" tabIndex={-1} ref={headingRef}>
              {settings.assistant}
            </h2>
            <button type="button" className="btn-link sheet-talk" onClick={onTalk}>
              {decline.talk}
            </button>
          </div>
          <button type="button" className="icon-button" onClick={close} aria-label={ui.close}>
            <CloseIcon />
          </button>
        </header>

        <div className="chat-list" ref={listRef} aria-live="polite">
          <p className="chat-ai-off">{fix48.aiOff}</p>
          {chat.messages.map((m) => (
            <Message key={m.id} m={m} data={data} onFeedback={chat.feedback} onTag={chat.feedbackTag} onCard={onCard} onUndo={onUndo} onRule={onRule} ruleLimit={ruleLimit} scanning={scanning} />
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
              <button
                key={id}
                type="button"
                className={`chip${id === 'freeze' ? ' chip-primary' : ''}`}
                onClick={() => chat.button(id)}
                aria-disabled={chat.busy ? 'true' : undefined}
              >
                {/* Every option shows its cost: the move chip says it's free (decision 48). */}
                {buttonLabel(id === 'move' ? 'moveFree' : id, data)}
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
            <button type="submit" className="btn-send" disabled={!draft.trim() || chat.busy} aria-label={ui.send}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 16V4M4.5 9.5 10 4l5.5 5.5" />
              </svg>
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

function Message({ m, data, onFeedback, onTag, onCard, onUndo, onRule, ruleLimit, scanning }) {
  if (m.kind === 'rule') return <RuleCard m={m} limit={ruleLimit} onRule={onRule} scanning={scanning} />;
  if (m.kind === 'confirm') return <ConfirmCard m={m} data={data} onCard={onCard} scanning={scanning} />;
  if (m.kind === 'moved') return <MovedCard m={m} onUndo={onUndo} />;
  if (m.kind === 'system') {
    return (
      <p className="chat-system" role="status">
        {m.text}
      </p>
    );
  }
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
      <div className="od-chat">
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
      {/* The whole flow in the chat (decision 59): never first, never pre-selected. */}
      {onCard && !m.used && (
        <button type="button" className="btn btn-secondary btn-small od-use" onClick={() => onCard('od', m.id)}>
          {decline.useOverdraft}
        </button>
      )}
      </div>
      </Unfold>
    );
  }
  // opening and assistant replies
  return (
    <div className={`bubble bubble-ai${m.replyId === 'C6' ? ' bubble-safety' : ''}`} data-reply={m.replyId}>
      {m.replyId === 'C6' ? (
        <span className="sender safety-label">
          <LockIcon size={16} />
          {trust.safetyLabel}
        </span>
      ) : (
        <span className="sender">
          <Logo size={16} />
          {settings.assistant}
        </span>
      )}
      {/* Only a new reply streams in; reopening the chat shows the old ones at once. */}
      {m.kind === 'assistant' && Date.now() - (m.at || 0) < m.text.split(' ').length * 60 + 600 ? <StreamText text={m.text} /> : <p>{m.text}</p>}
      {/* What it used, and when: under any reply that shows a figure. */}
      {m.kind === 'assistant' && m.text.includes('€') && m.intent !== 'autoTopUp' && <span className="reply-source">{pass46.source(data)}</span>}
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
