import { confirm, decline, moneyCard, pass46, ui } from '../copy.js';
import { eur, eurCents } from '../format.js';

// Shared by the Confirm screen and the in-chat confirm card (decision 55), so
// both show the same From → To and the same "Free · Instant" (rules, not AI).

export function TransferCard({ data, dataDown = false }) {
  return (
    <>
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
    </>
  );
}

// The overdraft's cost, one card: shared by the Overdraft confirm screen and
// the in-chat overdraft card (decision 59).
export function OverdraftFacts({ data }) {
  return (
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
  );
}

export function FreeInstantPills() {
  // "Free. Instant." as two pills, beside the button they describe
  return (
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
