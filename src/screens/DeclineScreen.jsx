import { useEffect, useState } from 'react';
import AppScreen from '../components/AppScreen.jsx';
import { alerts, chat, chatButtons, decline } from '../copy.js';
import { eur } from '../format.js';

export const SKELETON_MS = 800; // E5: how long the reason "loads" before the screen shows what it can

// "Pay another way" with its cost under it (decision 28): on every decline screen.
function PayOtherButton({ primary, onClick }) {
  return (
    <button type="button" className={`btn ${primary ? 'btn-primary' : 'btn-secondary'} btn-with-cost`} onClick={onClick}>
      <span>{decline.payOther}</span>
      <span className="btn-cost">{decline.payOtherCost}</span>
    </button>
  );
}

// Screen 2: the decline. The reason is the title. Options cheapest first.
//   Normal: the free move is primary; Pay another way, Ask a question, Talk to us.
//   No savings (scenario 2): Pay another way first; the overdraft (only if
//     eligible) shows its cost and is never pre-selected; "You don't have to
//     use credit." (only when credit is on screen).
//   Reason not stated (scenario 8, E4): script S3, the three safe options, and
//     Ask a question (the assistant says what it can't see: C14).
//   Data can't load (E5): skeleton, then the title, then C13 inline with a
//     "Move money" button. No balance and no "you need" figure.
export default function DeclineScreen({
  data,
  notice,
  assistantOn,
  reasonUnknown,
  dataDown,
  onMove,
  onOverdraft,
  onPayOther,
  onAsk,
  onTalk,
  onTryAgain,
  onSettings,
  inert,
}) {
  const p = data.payment;
  const noSavings = data.savings.balance <= 0;
  const eligible = data.overdraft.eligible === true;
  const [loading, setLoading] = useState(Boolean(dataDown));
  useEffect(() => {
    if (!dataDown) return undefined;
    const t = setTimeout(() => setLoading(false), SKELETON_MS);
    return () => clearTimeout(t);
  }, [dataDown]);

  const askButton = assistantOn && (
    <button type="button" className="btn btn-secondary" onClick={onAsk}>
      {decline.ask}
    </button>
  );
  const talkButton = (
    <button type="button" className="btn btn-quiet" onClick={onTalk}>
      {decline.talk}
    </button>
  );
  const paymentLine = (
    <p className="payment-line">
      {p.merchant} · {eur(p.amount)} · {p.time}
    </p>
  );

  if (reasonUnknown) {
    const i = alerts.S3.indexOf('. ');
    return (
      <AppScreen title={alerts.S3.slice(0, i + 1)} titleId="decline-title" onSettings={onSettings} inert={inert}>
        {paymentLine}
        <p className="body-text">{alerts.S3.slice(i + 2)}</p>
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={onTryAgain}>
            {decline.tryAgain}
          </button>
          <PayOtherButton onClick={onPayOther} />
          {askButton}
          {talkButton}
        </div>
        {assistantOn && <p className="small-line">{decline.aiLine}</p>}
      </AppScreen>
    );
  }

  if (dataDown && loading) {
    return (
      <section className="app" aria-busy="true" aria-label={decline.title}>
        <div className="app-header" aria-hidden="true" />
        <div className="app-body">
          <div className="skel skel-title" />
          <div className="skel skel-title skel-short" />
          <div className="skel skel-line" />
          <div className="skel skel-line" />
          <div className="skel skel-button" />
          <div className="skel skel-button" />
          <div className="actions">{talkButton}</div>
        </div>
      </section>
    );
  }

  if (dataDown) {
    return (
      <AppScreen title={decline.title} titleId="decline-title" onSettings={onSettings} inert={inert}>
        {paymentLine}
        <p className="body-text" role="status">
          {chat.C13}
        </p>
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={onMove}>
            {chatButtons.moveMoney}
          </button>
          <PayOtherButton onClick={onPayOther} />
          {askButton}
          {talkButton}
        </div>
        {assistantOn && <p className="small-line">{decline.aiLine}</p>}
      </AppScreen>
    );
  }

  return (
    <AppScreen title={decline.title} titleId="decline-title" onSettings={onSettings} inert={inert}>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {paymentLine}
      <p className="body-text">{noSavings ? decline.creditBody(data) : decline.body(data)}</p>

      {noSavings ? (
        <div className="actions">
          <PayOtherButton primary onClick={onPayOther} />
          {eligible && (
            <button type="button" className="btn btn-secondary btn-with-cost" onClick={onOverdraft}>
              <span>{decline.useOverdraft}</span>
              <span className="btn-cost">{decline.overdraftCost(data)}</span>
            </button>
          )}
          {askButton}
          {talkButton}
          {eligible && <p className="small-line credit-line">{decline.noCreditNeeded}</p>}
        </div>
      ) : (
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={onMove}>
            {decline.primary(data)}
          </button>
          <PayOtherButton onClick={onPayOther} />
          {askButton}
          {talkButton}
        </div>
      )}

      {assistantOn && <p className="small-line">{decline.aiLine}</p>}
    </AppScreen>
  );
}
