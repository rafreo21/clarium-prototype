import AppScreen from '../components/AppScreen.jsx';
import { SwapText } from '../components/Motion.jsx';
import { confirm, decline, ui } from '../copy.js';
import { eur } from '../format.js';

// Scenario 2, only if eligible: Use your overdraft → this screen (cost shown,
// amount fixed at the suggested €25) → Face ID → Done (decision 13).
export default function OverdraftConfirmScreen({ data, onConfirm, onBack, onTalk, phase = null }) {
  const movedAmount = data.suggested_move;
  return (
    <AppScreen
      title={decline.useOverdraft}
      titleId="od-title"
      onBack={onBack}
      footer={
        <>
          <button
            type="button"
            className="btn btn-primary"
            onClick={phase ? undefined : onConfirm}
            aria-busy={phase === 'moving' ? 'true' : undefined}
          >
            <SwapText text={phase === 'moving' ? confirm.moving : phase === 'moved' ? confirm.moved(movedAmount) : confirm.button} />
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
        <div>
          <dt>{ui.overdraftExample}</dt>
          <dd>{data.overdraft.cost_example}</dd>
        </div>
        <div>
          <dt>{decline.toRepay}</dt>
          <dd>{decline.repayExample(data)}</dd>
        </div>
      </dl>
      <p className="body-text">{decline.afterDays(data)}</p>
      <p className="free-line">{confirm.need(data)}</p>
    </AppScreen>
  );
}
