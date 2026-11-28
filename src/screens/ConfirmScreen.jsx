import AppScreen from '../components/AppScreen.jsx';
import { PopNumber, SwapText } from '../components/Motion.jsx';
import { MinusIcon, PlusIcon } from '../components/Icons.jsx';
import { confirm, decline, moneyCard, pass46, ui } from '../copy.js';
import { eur, eurCents } from '../format.js';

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
          {/* "Free. Instant." as two pills, beside the button they describe */}
          <p className="pill-row">
            {confirm.freeInstant
              .split('.')
              .map((w) => w.trim())
              .filter(Boolean)
              .map((w) => (
                <span key={w} className="pill pill-accent">
                  <CheckIcon /> {w}
                </span>
              ))}
          </p>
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
      {/* From → To, with each account's balance (Monzo, Revolut). No balances
          when the data can't load (E5). */}
      <div className="transfer">
        <div className="transfer-row">
          <span className="acct-icon" aria-hidden="true">
            <SavingsIcon />
          </span>
          <span className="acct-name">
            {pass46.savings}
            <span className="acct-meta">{pass46.from}</span>
          </span>
          {!dataDown && <span className="acct-value">{eurCents(data.savings.balance)}</span>}
        </div>
        <span className="transfer-arrow" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 2v10M3 8l4 4 4-4" />
          </svg>
        </span>
        <div className="transfer-row">
          <span className="acct-icon" aria-hidden="true">
            <CurrentIcon />
          </span>
          <span className="acct-name">
            {pass46.current}
            <span className="acct-meta">
              {pass46.to}
              {!dataDown && ` · ${moneyCard.available}`}
            </span>
          </span>
          {!dataDown && <span className="acct-value">{eurCents(data.current.available)}</span>}
        </div>
      </div>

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

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7.5 5.8 10 11 4" />
    </svg>
  );
}

function SavingsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
      <path d="M3 10 12 4l9 6" />
      <path d="M8 14v3M12 14v3M16 14v3" />
    </svg>
  );
}

function CurrentIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 10h18M7 15h3" />
    </svg>
  );
}
