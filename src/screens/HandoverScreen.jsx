import { useEffect, useRef, useState } from 'react';
import { cssMs } from '../components/Motion.jsx';
import AppScreen from '../components/AppScreen.jsx';
import { chatButtons, decline, handover, settings, ui } from '../copy.js';
import { eur } from '../format.js';


// Screen 9: handover to a person. Connecting her is the main thing, with the
// wait as a pill. What's being shared shows first (before she reads anything
// else), with the details one tap away. The safe options stay at the bottom.
export default function HandoverScreen({ data, received, canMove, dataDown, onMove, onPayOther, onBack }) {
  const p = data.payment;
  const r = ui.receives;
  const [open, setOpen] = useState(false);
  const shareRef = useRef(null);
  // Opened: once it has grown, bring the whole list into view (nothing hides under the footer).
  useEffect(() => {
    if (!open) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(
      () => shareRef.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }),
      cssMs('--accordion-dur', 250)
    );
    return () => clearTimeout(t);
  }, [open]);
  return (
    <AppScreen
      title={handover.title}
      titleId="handover-title"
      onBack={onBack}
      variant="status"
      hero={
        <span className="status-icon status-icon-accent" aria-hidden="true">
          <HeadsetIcon />
        </span>
      }
      footer={
        <>
          <p className="footer-note">{handover.whileYouWait}</p>
          {canMove && (
            <button type="button" className="btn btn-primary" onClick={onMove}>
              {dataDown ? chatButtons.moveMoney : decline.primary(data)}
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onPayOther}>
            {decline.payOtherWithCost}
          </button>
        </>
      }
    >
      <p className="pill pill-wait" role="status">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <circle cx="8" cy="8" r="6.2" />
          <path d="M8 4.8V8l2.2 1.4" />
        </svg>
        {handover.wait}
      </p>

      <section className="share" aria-labelledby="receives-title" ref={shareRef}>
        <button
          type="button"
          className="share-head"
          aria-expanded={open}
          aria-controls="share-details"
          onClick={() => setOpen((o) => !o)}
        >
          <span id="receives-title" className="receives-title">
            {ui.receivesTitle}
          </span>
          <span className={`share-chevron${open ? ' is-open' : ''}`} aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M4 6.5 8 10.5 12 6.5" />
            </svg>
          </span>
        </button>
        <p className="pill-row share-pills">
          {handover.sharing.map((x) => (
            <span key={x} className="pill pill-accent">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 7.5 5.8 10 11 4" />
              </svg>
              {x}
            </span>
          ))}
        </p>
        <div className="t-acc" data-open={open ? 'true' : 'false'}>
          <div className="t-acc-panel">
            <div className="t-acc-panel-inner" id="share-details" inert={open ? undefined : ''}>
              <dl className="receives-list">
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
                            <strong>{line.who === 'user' ? ui.you : settings.assistant}:</strong> {line.text}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      ui.nothingYet
                    )
                  }
                />
                <Row k={r.tried} v={received.tried.length ? received.tried.join(' · ') : ui.nothingYet} />
                <Row k={r.wants} v={received.wants} />
              </dl>
            </div>
          </div>
        </div>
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

function HeadsetIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 13v-1a8 8 0 0 1 16 0v1" />
      <rect x="3" y="13" width="4" height="6" rx="1.5" />
      <rect x="17" y="13" width="4" height="6" rx="1.5" />
    </svg>
  );
}
