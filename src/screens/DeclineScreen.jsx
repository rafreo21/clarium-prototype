import AppScreen from '../components/AppScreen.jsx';
import { decline } from '../copy.js';
import { eur } from '../format.js';

// Screen 2: the decline. The reason is the title. Options cheapest first:
// the free move is primary; Pay another way, Ask a question, Talk to us follow.
export default function DeclineScreen({ data, notice, assistantOn, onMove, onPayOther, onAsk, onTalk, onSettings, inert }) {
  const p = data.payment;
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
      <p className="body-text">{decline.body(data)}</p>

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

      {assistantOn && <p className="small-line">{decline.aiLine}</p>}
    </AppScreen>
  );
}
