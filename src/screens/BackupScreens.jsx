import { useEffect, useState } from 'react';
import AppScreen from '../components/AppScreen.jsx';
import FrozenBody from '../components/FrozenBody.jsx';
import { CardIcon, LockIcon, ShieldIcon, TickIcon, TickList } from '../components/Icons.jsx';
import { CardToLock, SwitchTrack } from '../components/Motion.jsx';
import { alertOffer, backup, confirm, decline, done, fix48, ruleParts, settings, ui } from '../copy.js';
import { eur } from '../format.js';

// Backup moments (build spec 9b), reached with keys F and G from the panel.
// Words from the script's "Backup slide lines" and "Screen labels".


// ---------- F: suspected fraud block ----------

// F1 "Was this you?" Yes / No. No detail on why it was paused. Neither answer
// is pre-selected.
export function FraudAskScreen({ data, onYes, onNo, onTalk, onClose }) {
  const line = backup.fraudAsk(data);
  const [body, question] = [line.slice(0, line.indexOf('. ') + 1), line.slice(line.indexOf('. ') + 2)];
  return (
    <AppScreen
      onClose={onClose}
      title={question}
      titleId="f-ask-title"
      footer={
        <>
          <div className="actions-row">
            <button type="button" className="btn btn-secondary" onClick={onYes}>
              {backup.yes}
            </button>
            <button type="button" className="btn btn-secondary" onClick={onNo}>
              {backup.no}
            </button>
          </div>
          <button type="button" className="btn btn-quiet" onClick={onTalk}>
            {decline.talk}
          </button>
        </>
      }
    >
      <p className="body-text">{body}</p>
    </AppScreen>
  );
}

export const RELEASE_MS = 2500; // the risk rules decide; in the demo they release it after a moment

// F2 Yes → (Face ID) → "Thanks. We're checking it now…" The risk rules decide,
// not the AI. If released: "You can try your card again now." and a Done
// button (decision 66), the same way out as the ×.
export function FraudCheckingScreen({ onTalk, onClose }) {
  const [released, setReleased] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReleased(true), RELEASE_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <AppScreen
      onClose={onClose}
      title={released ? backup.fraudReleased : fix48.checkingTitle}
      titleId="f-check-title"
      variant="status"
      hero={
        <span className={`status-icon${released ? ' status-icon-accent' : ''}`} aria-hidden="true">
          {released ? <TickIcon size={32} /> : <ShieldIcon />}
        </span>
      }
      footer={
        <>
          {released && (
            <button type="button" className="btn btn-primary" onClick={onClose}>
              {done.doneButton}
            </button>
          )}
          <button type="button" className="btn btn-quiet" onClick={onTalk}>
            {decline.talk}
          </button>
        </>
      }
    >
      {!released && <p className="body-text">{backup.fraudYes}</p>}
      <p className="visually-hidden" role="status">
        {released ? backup.fraudReleased : ''}
      </p>
    </AppScreen>
  );
}

// F3 No → card frozen, new card on its way, call number shown.
export function FraudFrozenScreen({ onTalk, onClose }) {
  return (
    <AppScreen
      onClose={onClose}
      title={fix48.frozenTitle}
      titleId="f-frozen-title"
      variant="status"
      hero={<CardToLock label={ui.cardFrozen} card={<CardIcon />} lock={<LockIcon />} />}
      footer={
        <button type="button" className="btn btn-secondary" onClick={onTalk}>
          {decline.talk}
        </button>
      }
    >
      <FrozenBody />
    </AppScreen>
  );
}

// ---------- G: delegated recovery ----------

// The three limits, one ticked line each.
const guardrails = backup.guardrails.split(/(?<=\.)\s+/);

// G1 Set the rule once: choose a limit, Face ID to switch on.
export function RuleOfferScreen({ limit, onLimit, onConfirm, onNotNow, onTalk, onClose }) {
  return (
    <AppScreen
      onClose={onClose}
      title={backup.topUpsTitle}
      titleId="g-offer-title"
      footer={
        <>
          <button type="button" className="btn btn-primary" onClick={onConfirm}>
            {confirm.button}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onNotNow}>
            {alertOffer.notNow}
          </button>
          <button type="button" className="btn btn-quiet" onClick={onTalk}>
            {decline.talk}
          </button>
        </>
      }
    >
      <p className="body-text">{ruleParts.question}</p>
      <RuleFields id="g-limit-label" limit={limit} onLimit={onLimit} />
    </AppScreen>
  );
}

// The rule's parts: the limit, the note, the three limits as ticked lines.
// Shared by this screen and the in-chat card (decision 56).
export function RuleFields({ id, limit, onLimit }) {
  return (
    <>
      <div role="radiogroup" aria-labelledby={id} className="limit-group">
        <span id={id} className="setting-label">
          {ruleParts.choose}
        </span>
        <div className="segmented segmented-wide">
          {backup.ruleLimits.map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={limit === v}
              className="segment"
              onClick={() => onLimit(v)}
            >
              {eur(v)}
            </button>
          ))}
        </div>
      </div>
      <p className="free-line">{ruleParts.note}</p>
      <TickList items={guardrails} />
    </>
  );
}

// G2 It acts: after a payment goes through. Undo / Change your rule.
export function RuleActedScreen({ data, amount, undone, onUndo, onChange, onTalk, onClose }) {
  return (
    <AppScreen
      onClose={onClose}
      title={confirm.moved(amount)}
      titleId="g-acted-title"
      variant="status"
      hero={
        <span className="status-icon status-icon-accent" aria-hidden="true">
          <TickIcon size={32} />
        </span>
      }
      footer={
        <>
          {!undone && (
            <>
              <button type="button" className="btn btn-secondary" onClick={onUndo}>
                {backup.undo}
              </button>
              <button type="button" className="btn btn-secondary" onClick={onChange}>
                {backup.changeRule}
              </button>
            </>
          )}
          <button type="button" className="btn btn-quiet" onClick={onTalk}>
            {decline.talk}
          </button>
        </>
      }
    >
      <p className="body-text">{backup.ruleActed(data, amount)}</p>
      {undone && (
        <p className="notice" role="status">
          {done.afterUndo(amount)}
        </p>
      )}
    </AppScreen>
  );
}

// G3 Settings › Automatic top-ups: the rule, its limit, every automatic move,
// and a switch to turn it off.
export function RulesScreen({ data, on, limit, moves, onToggle, onBack, onTalk }) {
  return (
    <AppScreen
      title={backup.topUpsTitle}
      titleId="g-rules-title"
      onBack={onBack}
      footer={
        <button type="button" className="btn btn-quiet" onClick={onTalk}>
          {decline.talk}
        </button>
      }
    >
      <div className="setting-row">
        <span id="g-rule-label" className="setting-label">
          {backup.topUpsTitle}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="g-rule-label"
          className="switch"
          onClick={() => onToggle(!on)}
        >
          <SwitchTrack on={on} />
          <span className="switch-text">{on ? settings.on : settings.off}</span>
        </button>
      </div>
      <p className="body-text">{ruleParts.question}</p>
      <div className="setting-row">
        <span className="setting-label">{backup.limitLabel}</span>
        <span className="setting-value">{eur(limit)}</span>
      </div>
      <TickList items={guardrails} />
      <section className="moves" aria-labelledby="g-moves-title">
        <h2 id="g-moves-title" className="can-see-title">
          {backup.movesTitle}
        </h2>
        <ul className="moves-list">
          {moves.map((m, i) => (
            <li key={i}>
              <span>
                {m.time} · {m.merchant} {eur(m.payment)}
              </span>
              <strong>{backup.fromSavings(m.amount)}</strong>
            </li>
          ))}
        </ul>
      </section>
    </AppScreen>
  );
}
