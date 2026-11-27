import AppScreen from '../components/AppScreen.jsx';
import { confirm, decline, ui } from '../copy.js';
import { eur } from '../format.js';

// Scenario 2, only if eligible: Use your overdraft → this screen (cost shown,
// amount fixed at the suggested €25) → Face ID → Done (decision 13).
export default function OverdraftConfirmScreen({ data, onConfirm, onBack, onTalk }) {
  return (
    <AppScreen
      title={decline.useOverdraft}
      titleId="od-title"
      onBack={onBack}
      footer={
        <>
          <button type="button" className="btn btn-primary" onClick={onConfirm}>
            {confirm.button}
          </button>
          <button type="button" className="btn btn-quiet" onClick={onTalk}>
            {decline.talk}
          </button>
        </>
      }
    >
      <dl className="od-facts">
        <div>
          <dt>{ui.overdraftAmount}</dt>
          <dd>{eur(data.suggested_move)}</dd>
        </div>
        <div>
          <dt>{ui.overdraftRate}</dt>
          <dd>{data.overdraft.rate_text}</dd>
        </div>
      </dl>
      <p className="need-line">{decline.overdraftCost(data)}</p>
      <p className="free-line">{confirm.need(data)}</p>
    </AppScreen>
  );
}
