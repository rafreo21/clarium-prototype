import AppScreen from '../components/AppScreen.jsx';
import { PopNumber, SwapText } from '../components/Motion.jsx';
import { MinusIcon, PlusIcon } from '../components/Icons.jsx';
import { FreeInstantPills, TransferCard } from '../components/MoveParts.jsx';
import { confirm, decline, ui } from '../copy.js';
import { eur } from '../format.js';

export const STEP = 5;

// Smallest whole-€5 amount that covers what's needed (€24.40 -> €25), and the
// most she can move (her Savings balance). Both come from the data.
// E5 (data can't load): the needed amount is unknown, so she can pick from €5;
// it starts at the payment amount rounded up to €5 (€42.60 -> €45), a known
// figure, not a guess about her balance.
export function stepperRange(d, dataDown = false) {
  const max = Math.floor(d.savings.balance / STEP) * STEP;
  if (dataDown) return { min: STEP, max, start: Math.ceil(d.payment.amount / STEP) * STEP };
  const min = Math.ceil(d.needed / STEP) * STEP;
  return { min, max, start: min };
}

// Screen 3: confirm the move, with the amount stepper.
export default function ConfirmScreen({ data, amount, setAmount, onConfirm, onBack, onTalk, dataDown = false, phase = null }) {
  const { min, max } = stepperRange(data, dataDown);
  const movedAmount = amount;
  const down = () => setAmount(Math.max(min, amount - STEP));
  const up = () => setAmount(Math.min(max, amount + STEP));

  return (
    <AppScreen
      title={confirm.title(amount)}
      titleId="confirm-title"
      onBack={onBack}
      footer={
        <>
          <FreeInstantPills />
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
      <TransferCard data={data} dataDown={dataDown} />

      <div className="stepper" role="group" aria-label={ui.amount}>
        <button type="button" className="step-btn" onClick={down} disabled={amount <= min} aria-label={ui.stepDown(STEP)}>
          <MinusIcon />
        </button>
        <output className="step-value" aria-live="polite">
          <PopNumber text={eur(amount)} />
        </output>
        <button type="button" className="step-btn" onClick={up} disabled={amount >= max} aria-label={ui.stepUp(STEP)}>
          <PlusIcon />
        </button>
      </div>

      <div className="amount-notes">
        {!dataDown && <p className="need-line">{confirm.need(data)}</p>}
        <p className="small-line">{confirm.savingsAfter(data, amount)}</p>
      </div>
    </AppScreen>
  );
}

