import AppScreen from '../components/AppScreen.jsx';
import { MinusIcon, PlusIcon } from '../components/Icons.jsx';
import { confirm, decline, ui } from '../copy.js';
import { eur } from '../format.js';

export const STEP = 5;

// Smallest whole-€5 amount that covers what's needed (€24.40 -> €25), and the
// most she can move (her Savings balance). Both come from the data.
export function stepperRange(d) {
  const min = Math.ceil(d.needed / STEP) * STEP;
  const max = Math.floor(d.savings.balance / STEP) * STEP;
  return { min, max };
}

// Screen 3: confirm the move, with the amount stepper.
export default function ConfirmScreen({ data, amount, setAmount, onConfirm, onBack, onTalk }) {
  const { min, max } = stepperRange(data);
  const down = () => setAmount(Math.max(min, amount - STEP));
  const up = () => setAmount(Math.min(max, amount + STEP));

  return (
    <AppScreen title={confirm.title(amount)} titleId="confirm-title" onBack={onBack}>
      <div className="stepper" role="group" aria-label={ui.amount}>
        <button type="button" className="step-btn" onClick={down} disabled={amount <= min} aria-label={ui.stepDown(STEP)}>
          <MinusIcon />
        </button>
        <output className="step-value" aria-live="polite">
          {eur(amount)}
        </output>
        <button type="button" className="step-btn" onClick={up} disabled={amount >= max} aria-label={ui.stepUp(STEP)}>
          <PlusIcon />
        </button>
      </div>

      <p className="need-line">{confirm.need(data)}</p>
      <p className="free-line">{confirm.freeInstant}</p>

      <div className="actions">
        <button type="button" className="btn btn-primary" onClick={onConfirm}>
          {confirm.button}
        </button>
        <button type="button" className="btn btn-quiet" onClick={onTalk}>
          {decline.talk}
        </button>
      </div>
    </AppScreen>
  );
}
