import AppScreen from '../components/AppScreen.jsx';
import { alerts, decline } from '../copy.js';
import { eur } from '../format.js';

// Screen 2: the decline. The reason is the title. Options cheapest first.
//   Normal: the free move is primary; Pay another way, Ask a question, Talk to us.
//   No savings (scenario 2): Pay another way first; the overdraft (only if
//     eligible) shows its cost and is never pre-selected; "You don't have to
//     use credit." (only when credit is on screen).
//   Reason not stated (scenario 8, E4): script S3 and the three safe options.
export default function DeclineScreen({
  data,
  notice,
  assistantOn,
  reasonUnknown,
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

  if (reasonUnknown) {
    const i = alerts.S3.indexOf('. ');
    return (
      <AppScreen title={alerts.S3.slice(0, i + 1)} titleId="decline-title" onSettings={onSettings} inert={inert}>
        <p className="payment-line">
          {p.merchant} · {eur(p.amount)} · {p.time}
        </p>
        <p className="body-text">{alerts.S3.slice(i + 2)}</p>
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={onTryAgain}>
            {decline.tryAgain}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onPayOther}>
            {decline.payOther}
          </button>
          <button type="button" className="btn btn-quiet" onClick={onTalk}>
            {decline.talk}
          </button>
        </div>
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

      <p className="payment-line">
        {p.merchant} · {eur(p.amount)} · {p.time}
      </p>
      <p className="body-text">{noSavings ? decline.creditBody(data) : decline.body(data)}</p>

      {noSavings ? (
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={onPayOther}>
            {decline.payOther}
          </button>
          {eligible && (
            <button type="button" className="btn btn-secondary btn-with-cost" onClick={onOverdraft}>
              <span>{decline.useOverdraft}</span>
              <span className="btn-cost">{decline.overdraftCost(data)}</span>
            </button>
          )}
          {assistantOn && (
            <button type="button" className="btn btn-secondary" onClick={onAsk}>
              {decline.ask}
            </button>
          )}
          <button type="button" className="btn btn-quiet" onClick={onTalk}>
            {decline.talk}
          </button>
          {eligible && <p className="small-line credit-line">{decline.noCreditNeeded}</p>}
        </div>
      ) : (
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={onMove}>
            {decline.primary(data)}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onPayOther}>
            {decline.payOther}
          </button>
          {assistantOn && (
            <button type="button" className="btn btn-secondary" onClick={onAsk}>
              {decline.ask}
            </button>
          )}
          <button type="button" className="btn btn-quiet" onClick={onTalk}>
            {decline.talk}
          </button>
        </div>
      )}

      {assistantOn && <p className="small-line">{decline.aiLine}</p>}
    </AppScreen>
  );
}
