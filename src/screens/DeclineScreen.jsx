import { Logo } from '../components/Icons.jsx';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cssMs } from '../components/Motion.jsx';
import AppScreen from '../components/AppScreen.jsx';
import ButtonWithNote from '../components/ButtonWithNote.jsx';
import { alerts, chat, chatButtons, decline, extraScenarios as xs, fix48, moneyCard, pass46, trust, ui } from '../copy.js';
import { eurCents } from '../format.js';

export const SKELETON_MS = 800; // E5: how long the reason "loads" before the screen shows what it can

// "Pay another way (no cost from us)": its cost in the label, like "(free)" (decision 33): on every decline screen.
function PayOtherButton({ primary, onClick }) {
  return (
    <button type="button" className={`btn ${primary ? 'btn-primary' : 'btn-secondary'}`} onClick={onClick}>
      {decline.payOtherWithCost}
    </button>
  );
}

// The payment leads (decision 46, as Revolut does): a shop icon with a
// declined badge, the amount struck through (it wasn't charged), a Declined
// pill, and the shop and time. Every figure from the data.
export function PaymentHeader({ data }) {
  const p = data.payment;
  return (
    <div className="pay-head">
      <span className="pay-icon" aria-hidden="true">
        <BagIcon />
        <span className="pay-badge">
          <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M2 2l6 6M8 2 2 8" />
          </svg>
        </span>
      </span>
      <span className="pay-text">
        <span className="pay-amount-row">
          <s className="pay-amount">{eurCents(p.amount)}</s>
          <span className="pill pill-ink">{pass46.declined}</span>
        </span>
        <span className="pay-meta">
          {p.merchant} · {p.time}
        </span>
      </span>
    </div>
  );
}

// The money card answers "why?" at a glance: what's in Current, what's held,
// what's available, and what's still needed.
export function MoneyCard({ data }) {
  return (
    <dl className="money-card">
      <div className="money-row">
        <dt>{moneyCard.inCurrent}</dt>
        <dd>{eurCents(data.current.balance)}</dd>
      </div>
      {data.current.pending.map((h) => (
        <div className="money-row" key={h.merchant}>
          <dt>
            {moneyCard.held(h.merchant)} <span className="pill">{ui.pending}</span>
          </dt>
          <dd>−{eurCents(h.amount)}</dd>
        </div>
      ))}
      <div className="money-row money-available">
        <dt>{moneyCard.available}</dt>
        <dd>{eurCents(data.current.available)}</dd>
      </div>
      <div className="money-row money-needed">
        <dt>{moneyCard.stillNeeded}</dt>
        <dd>{eurCents(data.needed)}</dd>
      </div>
    </dl>
  );
}

export function BagIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  );
}

// Screen 2: the decline. The reason is the title. Options cheapest first.
//   Normal: the free move is primary; Pay another way, Ask Clarium Assistant, Talk to us.
//   No savings (scenario 2): Pay another way first; the overdraft (only if
//     eligible) shows its cost and is never pre-selected; "You don't have to
//     use credit." (only when credit is on screen).
//   Reason not stated (scenario 8, E4): script S3, the three safe options, and
//     Ask a question (the assistant says what it can't see: C14).
//   Data can't load (E5): skeleton, then the title, then C13 inline with a
//     "Move money" button. No balance and no "you need" figure.
export default function DeclineScreen({
  data,
  notice,
  assistantOn,
  reasonUnknown,
  dataDown,
  gamblingBlock,
  repeatedShortfalls,
  onMove,
  onOverdraft,
  onPayOther,
  onAsk,
  onTalk,
  onTryAgain,
  onSettings,
  onBack,
  inert,
}) {
  const noSavings = data.savings.balance <= 0;
  const eligible = data.overdraft.eligible === true;
  // E5: skeleton loader and reveal (14). 'loading' → 'revealing' (skeleton
  // fades out as the screen fades in) → 'done'.
  const [phase, setPhase] = useState(dataDown ? 'loading' : 'done');
  const [revealed, setRevealed] = useState(false);
  const skelRef = useRef(null);
  useEffect(() => {
    if (!dataDown) return undefined;
    const t = setTimeout(() => setPhase('revealing'), SKELETON_MS);
    return () => clearTimeout(t);
  }, [dataDown]);
  useLayoutEffect(() => {
    if (phase !== 'revealing') return undefined;
    void skelRef.current?.offsetWidth; // flush before the reveal
    setRevealed(true);
    const t = setTimeout(() => setPhase('done'), cssMs('--reveal-dur', 300));
    return () => clearTimeout(t);
  }, [phase]);
  const loading = phase === 'loading';

  // The AI note sits under its own button, so the footer never hides it.
  // The AI pill says it's AI; how to turn it off is said in the chat (decision 50).
  const askButton = assistantOn && (
    <button type="button" className="btn btn-secondary btn-ask" onClick={onAsk} aria-label={`${decline.ask} (${fix48.aiPill})`}>
      <Logo size={22} /> <span>{decline.ask}</span> <span className="pill pill-accent">{fix48.aiPill}</span>
    </button>
  );
  const talkButton = (
    <button type="button" className="btn btn-quiet" onClick={onTalk}>
      {decline.talk}
    </button>
  );

  // H: a gambling block she set. Nothing to fix here: no fix button, no
  // assistant. How to turn it off, support, and Talk to us (decision 44).
  if (gamblingBlock) {
    return (
      <AppScreen
        title={xs.blockTitle}
        titleId="decline-title"
        variant="decline"
        hero={<PaymentHeader data={data} />}
        onSettings={onSettings}
        onBack={onBack}
        inert={inert}
        footer={
          <button type="button" className="btn btn-secondary" onClick={onTalk}>
            {decline.talk}
          </button>
        }
      >
        <p className="body-text">{xs.blockOff}</p>
        <p className="body-text">{xs.helpline}</p>
      </AppScreen>
    );
  }

  if (reasonUnknown) {
    const i = alerts.S3.indexOf('. ');
    return (
      <AppScreen
        title={alerts.S3.slice(0, i + 1)}
        titleId="decline-title"
        variant="decline"
        hero={<PaymentHeader data={data} />}
        onSettings={onSettings}
        onBack={onBack}
        inert={inert}
        footer={
          <>
            <button type="button" className="btn btn-primary" onClick={onTryAgain}>
              {decline.tryAgain}
            </button>
            <PayOtherButton onClick={onPayOther} />
            {askButton}
            {talkButton}
          </>
        }
      >
        <p className="body-text">{alerts.S3.slice(i + 2)}</p>
      </AppScreen>
    );
  }

  const skeleton = (
    <section className="app" aria-busy="true" aria-label={decline.title}>
      <div className="app-header" aria-hidden="true" />
      <div className="app-body">
        <div className="skel skel-title" />
        <div className="skel skel-title skel-short" />
        <div className="skel skel-card" />
      </div>
      <div className="app-footer skel-actions">
        <div className="skel skel-button" />
        <div className="skel skel-button" />
        {talkButton}
      </div>
    </section>
  );

  if (dataDown && loading) {
    return (
      <div className="t-skel skel-stage">
        <div className="t-skel-skeleton is-pulsing">{skeleton}</div>
      </div>
    );
  }

  if (dataDown && phase === 'revealing') {
    return (
      <div ref={skelRef} className={`t-skel skel-stage${revealed ? ' is-revealed' : ''}`}>
        <div className="t-skel-skeleton" aria-hidden="true" inert="">
          {skeleton}
        </div>
        <div className="t-skel-content">{dataDownScreen()}</div>
      </div>
    );
  }

  function dataDownScreen() {
    return (
      <AppScreen
        title={decline.title}
        titleId="decline-title"
        variant="decline"
        hero={<PaymentHeader data={data} />}
        onSettings={onSettings}
        onBack={onBack}
        inert={inert}
        footer={
          <>
            <button type="button" className="btn btn-primary" onClick={onMove}>
              {chatButtons.moveMoney}
            </button>
            <PayOtherButton onClick={onPayOther} />
            {askButton}
            {talkButton}
          </>
        }
      >
        <p className="body-text" role="status">
          {chat.C13}
        </p>
      </AppScreen>
    );
  }

  if (dataDown) return dataDownScreen();

  return (
    <AppScreen
      title={decline.title}
      titleId="decline-title"
        variant="decline"
        hero={<PaymentHeader data={data} />}
      onSettings={onSettings}
      onBack={onBack}
      inert={inert}
      reveal
      footer={
        noSavings ? (
          <>
            <PayOtherButton primary onClick={onPayOther} />
            {eligible && (
              <ButtonWithNote
                className="btn-secondary"
                onClick={onOverdraft}
                label={decline.useOverdraft}
                note={decline.overdraftCost(data)}
              />
            )}
            {askButton}
            {talkButton}
          </>
        ) : (
          <>
            <button type="button" className="btn btn-primary" onClick={onMove}>
              {decline.primary(data)}
            </button>
            {/* One clear fix at the till: Pay another way only when the assistant is off (decision 51). */}
            {!assistantOn && <PayOtherButton onClick={onPayOther} />}
            {askButton}
            {talkButton}
          </>
        )
      }
    >
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      <div className="t-stagger-line t-stagger-line--2">
        <MoneyCard data={data} />
        <p className="as-of">{moneyCard.asOf(data)}</p>
        {!noSavings && <p className="not-charged">{trust.notCharged(data)}</p>}
      </div>
      {noSavings && eligible && <p className="credit-note">{decline.noCreditNeeded}</p>}
      {repeatedShortfalls && (
        <p className="tight-card">
          {xs.tight}{' '}
          <button type="button" className="btn-link" onClick={onTalk}>
            {decline.talk}
          </button>
        </p>
      )}
    </AppScreen>
  );
}
