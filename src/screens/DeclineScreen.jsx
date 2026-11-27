import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cssMs } from '../components/Motion.jsx';
import AppScreen from '../components/AppScreen.jsx';
import ButtonWithNote from '../components/ButtonWithNote.jsx';
import { alerts, chat, chatButtons, decline, extraScenarios as xs, moneyCard } from '../copy.js';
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

// The money card answers "why?" at a glance: the payment, what's in Current,
// what's held, what's available, and what's still needed. Every figure from
// the data. `paymentOnly` (E4, E5): just the payment row, no balances.
export function MoneyCard({ data, paymentOnly = false }) {
  const p = data.payment;
  return (
    <dl className="money-card">
      <div className="money-row money-payment">
        <dt>
          {moneyCard.thisPayment}
          <span className="money-meta">
            {p.merchant} · {p.time}
          </span>
        </dt>
        <dd>{eurCents(p.amount)}</dd>
      </div>
      {!paymentOnly && (
        <>
          <div className="money-row">
            <dt>{moneyCard.inCurrent}</dt>
            <dd>{eurCents(data.current.balance)}</dd>
          </div>
          {data.current.pending.map((h) => (
            <div className="money-row" key={h.merchant}>
              <dt>{moneyCard.held(h.merchant)}</dt>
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
        </>
      )}
    </dl>
  );
}

// Screen 2: the decline. The reason is the title. Options cheapest first.
//   Normal: the free move is primary; Pay another way, Ask a question, Talk to us.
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

  const askButton = assistantOn && (
    <button type="button" className="btn btn-secondary" onClick={onAsk}>
      {decline.ask}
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
        onSettings={onSettings}
        inert={inert}
        footer={
          <button type="button" className="btn btn-secondary" onClick={onTalk}>
            {decline.talk}
          </button>
        }
      >
        <MoneyCard data={data} paymentOnly />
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
        onSettings={onSettings}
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
        <MoneyCard data={data} paymentOnly />
        {assistantOn && <p className="small-line">{decline.aiLine}</p>}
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
        onSettings={onSettings}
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
        <MoneyCard data={data} paymentOnly />
        <p className="body-text" role="status">
          {chat.C13}
        </p>
        {assistantOn && <p className="small-line">{decline.aiLine}</p>}
      </AppScreen>
    );
  }

  if (dataDown) return dataDownScreen();

  return (
    <AppScreen
      title={decline.title}
      titleId="decline-title"
      onSettings={onSettings}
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
            {eligible && <p className="small-line credit-line">{decline.noCreditNeeded}</p>}
            {askButton}
            {talkButton}
          </>
        ) : (
          <>
            <button type="button" className="btn btn-primary" onClick={onMove}>
              {decline.primary(data)}
            </button>
            <PayOtherButton onClick={onPayOther} />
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
      </div>
      {repeatedShortfalls && (
        <p className="tight-card">
          {xs.tight}{' '}
          <button type="button" className="btn-link" onClick={onTalk}>
            {decline.talk}
          </button>
        </p>
      )}
      {assistantOn && <p className="small-line">{decline.aiLine}</p>}
    </AppScreen>
  );
}
