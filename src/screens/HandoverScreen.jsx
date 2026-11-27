import AppScreen from '../components/AppScreen.jsx';
import { chatButtons, decline, handover, settings, ui } from '../copy.js';
import { eur } from '../format.js';

// Screen 9: handover to a person. What Ama sees (script), the safe options
// that still work, and what the person receives, built from what happened.
export default function HandoverScreen({ data, received, canMove, dataDown, onMove, onPayOther, onBack }) {
  const p = data.payment;
  const r = ui.receives;
  return (
    <AppScreen
      title={decline.talk}
      titleId="handover-title"
      onBack={onBack}
      footer={
        <>
          {canMove && (
            <button type="button" className="btn btn-primary" onClick={onMove}>
              {dataDown ? chatButtons.moveMoney : decline.primary(data)}
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onPayOther}>
            {decline.payOther}
          </button>
        </>
      }
    >
      <p className="body-text" role="status">
        {handover.text}
      </p>

      <section className="receives" aria-labelledby="receives-title">
        <h2 id="receives-title" className="receives-title">
          {ui.receivesTitle}
        </h2>
        <dl>
          {received.reason && <Row k={r.reason} v={received.reason} />}
          <Row k={r.amount} v={eur(p.amount)} />
          <Row k={r.merchant} v={p.merchant} />
          <Row k={r.time} v={p.time} />
          <Row k={r.shown} v={received.shown.join(' → ')} />
          <Row
            k={r.chat}
            v={
              received.chat.length ? (
                <ul className="receives-chat">
                  {received.chat.map((line, i) => (
                    <li key={i}>
                      <strong>{line.who === 'user' ? data.customer.name : settings.assistant}:</strong> {line.text}
                    </li>
                  ))}
                </ul>
              ) : (
                ui.nothingYet
              )
            }
          />
          <Row k={r.tried} v={received.tried.length ? received.tried.join(', ') : ui.nothingYet} />
          <Row k={r.wants} v={received.wants} />
        </dl>
      </section>
    </AppScreen>
  );
}

function Row({ k, v }) {
  return (
    <div className="receives-row">
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
