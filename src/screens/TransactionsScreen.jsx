import AppScreen from '../components/AppScreen.jsx';
import { decline, fix48, pass46, ui } from '../copy.js';
import { eurCents } from '../format.js';

// Transactions (decision 53): where Back on the decline screen goes. Only
// what the data holds: the declined payment and the pending one. Tapping the
// declined payment opens it again.
export default function TransactionsScreen({ data, moved, onOpen, onSettings, onTalk }) {
  const p = data.payment;
  return (
    <AppScreen
      title={fix48.transactions}
      titleId="tx-title"
      onSettings={onSettings}
      footer={
        <button type="button" className="btn btn-quiet" onClick={onTalk}>
          {decline.talk}
        </button>
      }
    >
      <ul className="tx-list">
        {moved && (
          <li>
            <div className="tx-row">
              <KindIcon kind="savings" />
              <span className="tx-main">
                <span className="tx-name">{moved.via === 'overdraft' ? fix48.txFromOverdraft : fix48.txFromSavings}</span>
                <span className="tx-meta">{p.time}</span>
              </span>
              <span className="tx-right">
                <span className="tx-amount">+{eurCents(moved.amount)}</span>
              </span>
              <span className="tx-chevron-space" aria-hidden="true" />
            </div>
          </li>
        )}
        <li>
          <button type="button" className="tx-row tx-open" onClick={onOpen} aria-label={fix48.openPayment(p.merchant)}>
            <KindIcon kind={p.kind} />
            <span className="tx-main">
              <span className="tx-name">{p.merchant}</span>
              <span className="tx-meta">{p.time}</span>
            </span>
            <span className="tx-right">
              <span className="tx-amount tx-struck">{eurCents(p.amount)}</span>
              <span className="pill pill-ink">{pass46.declined}</span>
            </span>
            <svg className="tx-chevron" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M6 3.5 10.5 8 6 12.5" />
            </svg>
          </button>
        </li>
        {data.current.pending.map((h) => (
          <li key={h.merchant}>
            <div className="tx-row">
              <KindIcon kind={h.kind} />
              <span className="tx-main">
                <span className="tx-name">{h.merchant}</span>
              </span>
              <span className="tx-right">
                <span className="tx-amount">−{eurCents(h.amount)}</span>
                <span className="pill">{ui.pending}</span>
              </span>
              <span className="tx-chevron-space" aria-hidden="true" />
            </div>
          </li>
        ))}
        {(data.recent || []).map((r) => (
          <li key={r.merchant}>
            <div className="tx-row">
              <KindIcon kind={r.kind} />
              <span className="tx-main">
                <span className="tx-name">{r.merchant}</span>
                <span className="tx-meta">{r.time}</span>
              </span>
              <span className="tx-right">
                <span className="tx-amount">−{eurCents(r.amount)}</span>
              </span>
              <span className="tx-chevron-space" aria-hidden="true" />
            </div>
          </li>
        ))}
      </ul>
    </AppScreen>
  );
}

// One icon per kind of spending, so the list reads at a glance.
const PATHS = {
  groceries: ['M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z', 'M9 8V6.5a3 3 0 0 1 6 0V8'],
  entertainment: ['M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z', 'M10 9.5v5l4.5-2.5z'],
  transport: ['M6 4h12a2 2 0 0 1 2 2v10H4V6a2 2 0 0 1 2-2z', 'M4 11h16M8 16v2M16 16v2', 'M8 13.5h.01M16 13.5h.01'],
  health: ['M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z'],
  savings: ['M4 10h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z', 'M3 10 12 4l9 6', 'M8 14v3M12 14v3M16 14v3'],
};
function KindIcon({ kind }) {
  return (
    <span className={`tx-icon tx-${kind}`} aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {(PATHS[kind] || PATHS.groceries).map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    </span>
  );
}
