import { useEffect, useRef, useState } from 'react';
import { LockIcon, Logo, TickIcon, TransferStopIcon } from './Icons.jsx';
import { cssMs, useOpened, SuccessCheck } from './Motion.jsx';
import { FreeInstantPills, OverdraftFacts, TransferCard } from './MoveParts.jsx';
import { alertOffer, backup, chatMove, confirm, decline, done, fix48, ui } from '../copy.js';
import { RuleFields } from '../screens/BackupScreens.jsx';
import { eur } from '../format.js';

// The fix inside the chat (decision 55). A Clarium card, not an assistant
// bubble: the rules move the money, the AI only suggested it. Same parts as
// the Confirm screen. It opens with the accordion pattern (transitions.dev)
// and closes to one line once it's done or cancelled.
export function ConfirmCard({ m, data, onCard, scanning }) {
  const ref = useRef(null);
  const headRef = useRef(null);
  const shown = useOpened(ref);
  const live = m.state === 'open' || m.state === 'failed';
  const od = m.via === 'overdraft';
  useEffect(() => {
    if (live) headRef.current?.focus();
  }, [m.state]); // eslint-disable-line react-hooks/exhaustive-deps
  // Once it has closed, its buttons go, so nothing stale can be reached.
  const [kept, setKept] = useState(true);
  useEffect(() => {
    if (live) return undefined;
    const t = setTimeout(() => setKept(false), cssMs('--acc-collapse', 200) + 50);
    return () => clearTimeout(t);
  }, [live]);

  return (
    <section className="move-card" aria-labelledby={`card-${m.id}`} data-state={m.state}>
      <span className="sender sender-clarium">
        <Logo size={16} />
        {ui.wordmark}
        <span className="pill pill-secure">
          <LockIcon size={12} /> {ui.faceId}
        </span>
      </span>
      {kept && (
      <div ref={ref} className="t-acc" data-open={shown && live ? 'true' : 'false'}>
        <div className="t-acc-panel">
          <div className="t-acc-panel-inner" inert={live ? undefined : ''}>
            {m.state === 'failed' ? (
              <div className="move-card-body move-card-error">
                <span className="status-icon status-icon-sm" aria-hidden="true">
                  <TransferStopIcon size={22} />
                </span>
                <h3 id={`card-${m.id}`} className="move-card-title" tabIndex={-1} ref={headRef}>
                  {fix48.e1Title}
                </h3>
                <p className="pill-row">
                  <span className="pill pill-safe">
                    <TickIcon /> {fix48.noMoneyMoved}
                  </span>
                </p>
                <button type="button" className="btn btn-primary" onClick={() => onCard('retry')} disabled={scanning}>
                  {decline.tryAgain}
                </button>
                <button type="button" className="btn btn-quiet" onClick={() => onCard('talk')}>
                  {decline.talk}
                </button>
              </div>
            ) : (
              <div className="move-card-body">
                <h3 id={`card-${m.id}`} className="move-card-title" tabIndex={-1} ref={headRef}>
                  {od ? decline.useOverdraft : confirm.title(m.amount)}
                </h3>
                {od ? (
                  <>
                    {/* The cost first, as on the Overdraft confirm screen (decision 59). */}
                    <OverdraftFacts data={data} />
                    <p className="move-card-note">{decline.afterDays(data)}</p>
                    <p className="need-line">{confirm.need(data)}</p>
                  </>
                ) : (
                  <>
                    <TransferCard data={data} />
                    <div className="move-card-need">
                      <p className="need-line">{confirm.need(data)}</p>
                      <FreeInstantPills />
                    </div>
                  </>
                )}
                <button type="button" className="btn btn-primary" onClick={() => onCard('confirm')} disabled={scanning}>
                  {confirm.button}
                </button>
                <div className={`move-card-links${od ? ' move-card-links-center' : ''}`}>
                  {!od && (
                    <button type="button" className="btn-link" onClick={() => onCard('change')}>
                      {chatMove.changeAmount}
                    </button>
                  )}
                  <button type="button" className="btn-link" onClick={() => onCard('cancel')}>
                    {fix48.cancel}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      )}
      {!live && (
        <p className="move-card-summary">
          {m.state === 'done' ? (
            <>
              <TickIcon /> {od ? decline.useOverdraft : confirm.title(m.amount)} · {chatMove.confirmed}
            </>
          ) : m.state === 'cancelled' ? (
            chatMove.cancelled
          ) : (
            od ? decline.useOverdraft : confirm.title(m.amount)
          )}
        </p>
      )}
    </section>
  );
}

// The result, from Clarium (not the AI, so no "Was this helpful?").
export function MovedCard({ m, onUndo }) {
  const full = m.via === 'overdraft' ? done.overdraft(m.amount) : done.title(m.amount);
  // The next step at the till, as on the Done screen (decision 63).
  const [title, line] = [full.split('. ')[0] + '.', done.tapAgain];
  return (
    <section className="moved-card" aria-label={`${title} ${line}`}>
      <span className="sender sender-clarium">
        <Logo size={16} />
        {ui.wordmark}
      </span>
      <div className="moved-head">
        <SuccessCheck size={30} />
        <div>
          <p className="moved-title">{title}</p>
          <p className="moved-line">{line}</p>
        </div>
      </div>
      <p className="moved-row">
        <span>{done.available(m.available).replace(`: ${eur(m.available)}`, '')}</span>
        <strong>{eur(m.available)}</strong>
      </p>
      {/* No Undo for the overdraft, as on the Done screen (decision 59). */}
      {!m.undone && m.via !== 'overdraft' && (
        <div className="moved-undo">
          {/* A small Undo link, as on the Done screen (decision 63). */}
          <button type="button" className="btn-link undo-link" onClick={() => onUndo(m.id)} aria-label={done.undoName(m.amount)}>
            {done.undoLink}
          </button>
          <span className="moved-undo-note">{chatMove.undoWithin}</span>
        </div>
      )}
    </section>
  );
}

// Automatic top-ups, set up inside the chat (decision 56). A Clarium card with
// the same parts as the G rule screen. Nothing is on until Face ID.
export function RuleCard({ m, limit, onRule, scanning }) {
  const ref = useRef(null);
  const headRef = useRef(null);
  const shown = useOpened(ref);
  const live = m.state === 'open';
  useEffect(() => {
    if (live) headRef.current?.focus();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [kept, setKept] = useState(true);
  useEffect(() => {
    if (live) return undefined;
    const t = setTimeout(() => setKept(false), cssMs('--acc-collapse', 200) + 50);
    return () => clearTimeout(t);
  }, [live]);
  return (
    <section className="move-card" aria-labelledby={`rule-${m.id}`} data-state={m.state}>
      <span className="sender sender-clarium">
        <Logo size={16} />
        {ui.wordmark}
        <span className="pill pill-secure">
          <LockIcon size={12} /> {ui.faceId}
        </span>
      </span>
      {kept && (
        <div ref={ref} className="t-acc" data-open={shown && live ? 'true' : 'false'}>
          <div className="t-acc-panel">
            <div className="t-acc-panel-inner" inert={live ? undefined : ''}>
              <div className="move-card-body">
                <h3 id={`rule-${m.id}`} className="move-card-title" tabIndex={-1} ref={headRef}>
                  {backup.topUpsTitle}
                </h3>
                <RuleFields id={`rule-limit-${m.id}`} limit={limit} onLimit={(v) => onRule('limit', v)} />
                <button type="button" className="btn btn-primary" onClick={() => onRule('confirm')} disabled={scanning}>
                  {confirm.button}
                </button>
                <div className="move-card-links move-card-links-center">
                  <button type="button" className="btn-link" onClick={() => onRule('notNow')}>
                    {alertOffer.notNow}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {!live && (
        <p className="move-card-summary">
          {m.state === 'done' ? (
            <>
              <TickIcon /> {backup.topUpsTitle} · {backup.limitLabel} {eur(m.limit)} · {chatMove.confirmed}
            </>
          ) : (
            <>
              {backup.topUpsTitle} · {alertOffer.notNow}
            </>
          )}
        </p>
      )}
    </section>
  );
}
