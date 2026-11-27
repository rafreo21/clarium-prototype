import { useEffect, useMemo, useRef, useState } from 'react';
import PhoneFrame from './components/PhoneFrame.jsx';
import { freshData, checkNumbers, availableAfter } from './data.js';
import { createEventLog } from './events.js';
import { done as doneCopy } from './copy.js';
import LockScreen from './screens/LockScreen.jsx';
import DeclineScreen from './screens/DeclineScreen.jsx';
import ConfirmScreen, { stepperRange } from './screens/ConfirmScreen.jsx';
import FaceIdScreen from './screens/FaceIdScreen.jsx';
import DoneScreen from './screens/DoneScreen.jsx';
import PayOtherScreen from './screens/PayOtherScreen.jsx';
import HandoverScreen from './screens/HandoverScreen.jsx';

const DAYS = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };

// "Sat 11:42" -> { day: "Saturday", time: "11:42" }
function splitTime(stamp) {
  const [day, time] = stamp.split(' ');
  return { day: DAYS[day] || day, time };
}

const cents = (n) => Math.round(n * 100);

// Money moves only here, and only after Face ID.
function moveFromSavings(d, amount) {
  const next = structuredClone(d);
  next.current.balance = (cents(d.current.balance) + cents(amount)) / 100;
  next.current.available = (cents(d.current.available) + cents(amount)) / 100;
  next.savings.balance = (cents(d.savings.balance) - cents(amount)) / 100;
  return next;
}

export default function App() {
  const [data, setData] = useState(freshData);
  const [screen, setScreen] = useState('lock');
  const [amount, setAmount] = useState(() => stepperRange(freshData()).min);
  const [moved, setMoved] = useState(null); // { amount, before } after a successful move
  const [notice, setNotice] = useState(null); // e.g. "Move undone. €25 is back in Savings."
  const [offerAsked, setOfferAsked] = useState(false); // one flag, asked once in total
  const [lowBalanceAlert, setLowBalanceAlert] = useState(false);
  const [returnTo, setReturnTo] = useState('decline'); // where Back goes from Talk to us

  const { day, time } = useMemo(() => splitTime(data.payment.time), [data.payment.time]);

  const problems = checkNumbers(freshData());
  if (problems.length) console.warn('Clarium data does not add up:', problems);

  // Event log for the demo panel's Events tab (build spec 7b).
  const events = useMemo(() => createEventLog(), []);
  const declineLogged = useRef(false);
  useEffect(() => {
    if (declineLogged.current) return; // React dev mode runs effects twice
    declineLogged.current = true;
    events.log('decline_shown', 'push');
  }, [events]);
  useEffect(() => {
    if (import.meta.env.DEV) window.__clariumEvents = events; // for testing only
  }, [events]);

  const go = (next) => setScreen(next);

  const openPush = () => {
    events.log('push_opened');
    setNotice(null);
    go('decline');
  };

  const startMove = () => {
    events.log('fix_tapped', 'move');
    setNotice(null);
    go('confirm');
  };

  const confirmMove = () => go('faceid');

  const faceIdOk = () => {
    events.log('faceid_ok');
    const before = data;
    setData(moveFromSavings(data, amount));
    setMoved({ amount, before });
    events.log('fix_done', 'move');
    go('done');
    events.log('retry_success', 'simulated');
  };

  const undo = () => {
    events.log('undo');
    setData(moved.before);
    setNotice(doneCopy.afterUndo(moved.amount));
    setMoved(null);
    go('decline');
  };

  const payOther = () => {
    events.log('fix_tapped', 'pay_another_way');
    go('payother');
  };

  const talk = (from) => {
    events.log('handover_started', 'talk_to_us');
    setReturnTo(from);
    go('handover');
  };

  const answerOffer = (yes) => {
    setOfferAsked(true);
    setLowBalanceAlert(yes);
  };

  let content;
  switch (screen) {
    case 'lock':
      content = <LockScreen data={data} day={day} time={time} onOpen={openPush} />;
      break;
    case 'decline':
      content = (
        <DeclineScreen
          data={data}
          notice={notice}
          assistantOn={data.settings.assistant_on}
          onMove={startMove}
          onPayOther={payOther}
          onAsk={() => {}}
          onTalk={() => talk('decline')}
        />
      );
      break;
    case 'confirm':
      content = (
        <ConfirmScreen
          data={data}
          amount={amount}
          setAmount={setAmount}
          onConfirm={confirmMove}
          onBack={() => go('decline')}
          onTalk={() => talk('confirm')}
        />
      );
      break;
    case 'faceid':
      content = <FaceIdScreen onSuccess={faceIdOk} onTalk={() => talk('confirm')} />;
      break;
    case 'done':
      content = (
        <DoneScreen
          amount={moved.amount}
          available={availableAfter(moved.before, moved.amount)}
          viaOverdraft={false}
          showOffer={!offerAsked}
          onOffer={answerOffer}
          onUndo={undo}
          onTalk={() => talk('done')}
        />
      );
      break;
    case 'payother':
      content = (
        <PayOtherScreen
          showOffer={!offerAsked}
          onOffer={answerOffer}
          onBack={() => go('decline')}
          onTalk={() => talk('payother')}
        />
      );
      break;
    case 'handover':
      content = (
        <HandoverScreen data={data} onMove={startMove} onPayOther={payOther} onBack={() => go(returnTo)} />
      );
      break;
    default:
      content = null;
  }

  return (
    <main className="stage" data-low-balance-alert={lowBalanceAlert ? 'on' : 'off'}>
      <PhoneFrame time={time} darkStatus={screen === 'lock' || screen === 'faceid'}>
        {content}
      </PhoneFrame>
    </main>
  );
}
