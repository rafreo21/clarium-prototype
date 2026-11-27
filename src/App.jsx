import { useEffect, useMemo, useRef, useState } from 'react';
import PhoneFrame from './components/PhoneFrame.jsx';
import ChatSheet from './components/ChatSheet.jsx';
import { freshData, checkNumbers, availableAfter } from './data.js';
import { createEventLog } from './events.js';
import { useChat } from './useChat.js';
import { decline as declineCopy, done as doneCopy } from './copy.js';
import LockScreen from './screens/LockScreen.jsx';
import DeclineScreen from './screens/DeclineScreen.jsx';
import ConfirmScreen, { stepperRange } from './screens/ConfirmScreen.jsx';
import FaceIdScreen from './screens/FaceIdScreen.jsx';
import DoneScreen from './screens/DoneScreen.jsx';
import PayOtherScreen from './screens/PayOtherScreen.jsx';
import HandoverScreen from './screens/HandoverScreen.jsx';
import FrozenScreen from './screens/FrozenScreen.jsx';
import SettingsScreen from './screens/SettingsScreen.jsx';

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

// Names for "What Ama was shown" on the handover screen.
const SHOWN = {
  lock: 'Push',
  decline: 'Decline screen',
  chat: 'Chat',
  confirm: 'Confirm',
  faceid: 'Face ID',
  done: 'Done',
  payother: 'Pay another way',
  frozen: 'Card frozen',
  settings: 'Settings',
};

export default function App() {
  const [data, setData] = useState(freshData);
  const [screen, setScreen] = useState('lock');
  const [amount, setAmount] = useState(() => stepperRange(freshData()).min);
  const [moved, setMoved] = useState(null); // { amount, before } after a successful move
  const [notice, setNotice] = useState(null); // e.g. "Move undone. €25 is back in Savings."
  const [offerAsked, setOfferAsked] = useState(false); // one flag, asked once in total
  const [lowBalanceAlert, setLowBalanceAlert] = useState(false);
  const [backStack, setBackStack] = useState([]); // where Back goes from Talk to us / Settings (a stack)
  const [chatOpen, setChatOpen] = useState(false);
  const [faceIdFor, setFaceIdFor] = useState('move'); // 'move' | 'freeze'
  const [shown, setShown] = useState(['Push']); // screens shown, for the handover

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

  // After a move has gone through (and isn't undone), the decline is fixed:
  // nothing leads back to the decline screen except Undo (force).
  const go = (next, force = false) => {
    if (next === 'decline' && moved && !force) next = 'done';
    setScreen(next);
    const name = SHOWN[next];
    if (name) setShown((list) => (list[list.length - 1] === name ? list : [...list, name]));
  };

  // Talk to us and Settings remember where she came from; Back returns there.
  const goFrom = (from, next) => {
    setBackStack((stack) => [...stack, from]);
    go(next);
  };
  const goBack = () => {
    const prev = backStack[backStack.length - 1] || 'decline';
    setBackStack((stack) => stack.slice(0, -1));
    go(prev);
  };

  const openPush = () => {
    events.log('push_opened');
    setNotice(null);
    go('decline');
  };

  const startMove = () => {
    events.log('fix_tapped', 'move');
    setNotice(null);
    setChatOpen(false);
    setFaceIdFor('move');
    go('confirm');
  };

  const confirmMove = () => {
    setFaceIdFor('move');
    go('faceid');
  };

  const faceIdOk = () => {
    events.log('faceid_ok');
    if (faceIdFor === 'freeze') {
      events.log('card_frozen');
      go('frozen');
      return;
    }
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
    go('decline', true);
  };

  const payOther = () => {
    events.log('fix_tapped', 'pay_another_way');
    setChatOpen(false);
    go('payother');
  };

  const talk = (from, via = 'talk_to_us') => {
    events.log('handover_started', via);
    goFrom(from, 'handover');
  };

  const freeze = () => {
    setChatOpen(false);
    setFaceIdFor('freeze');
    go('faceid');
  };

  const openSettings = (from) => goFrom(from, 'settings');

  const answerOffer = (yes) => {
    setOfferAsked(true);
    setLowBalanceAlert(yes);
  };

  // The decline screen and the chat describe the decline as it happened
  // (balances at 11:42), never the balances after a move.
  const declineData = moved ? { ...moved.before, settings: data.settings } : data;

  const chat = useChat({
    data: declineData,
    events,
    actions: {
      startMove,
      payOther,
      freeze,
      closeChat: () => setChatOpen(false),
      handover: (via) => talk('decline', via),
      then: (what) => {
        if (what === 'confirm') startMove();
        else if (what === 'handover') talk('decline', 'person');
        else if (what === 'payother') payOther();
      },
    },
  });

  const openChat = () => {
    if (!data.settings.assistant_on) return;
    chat.open();
    setChatOpen(true);
    setShown((list) => (list[list.length - 1] === SHOWN.chat ? list : [...list, SHOWN.chat]));
  };

  const setAssistant = (on) => {
    setData((d) => ({ ...d, settings: { ...d.settings, assistant_on: on } }));
    if (!on) setChatOpen(false);
  };
  const setAlerts = (value) => setData((d) => ({ ...d, settings: { ...d.settings, alerts: value } }));

  // What the person receives on handover (script: reason code, amount,
  // merchant, time, what Ama was shown, the chat so far, what was tried,
  // and one line of what she wants).
  const received = useMemo(() => {
    const chatLines = chat.messages
      .filter((m) => m.kind === 'user' || m.kind === 'assistant')
      .map((m) => ({ who: m.kind, text: m.text }));
    const tried = events
      .entries()
      .filter((e) => ['fix_tapped', 'faceid_fail', 'fix_failed', 'fix_done', 'undo', 'card_frozen'].includes(e.name))
      .map((e) => (e.detail ? `${e.name} (${e.detail})` : e.name));
    const lastUser = [...chat.messages].reverse().find((m) => m.kind === 'user');
    return {
      reason: declineCopy.title,
      shown,
      chat: chatLines,
      tried,
      wants: lastUser ? `"${lastUser.text}"` : `"${declineCopy.talk}"`,
    };
    // events.entries() changes as events are logged; screen changes re-run this
  }, [chat.messages, shown, events, screen]);

  let content;
  switch (screen) {
    case 'lock':
      content = <LockScreen data={data} day={day} time={time} onOpen={openPush} />;
      break;
    case 'decline':
      content = (
        <>
          <DeclineScreen
            data={declineData}
            notice={notice}
            assistantOn={data.settings.assistant_on}
            onMove={startMove}
            onPayOther={payOther}
            onAsk={openChat}
            onTalk={() => talk('decline')}
            onSettings={() => openSettings('decline')}
            inert={chatOpen}
          />
          {chatOpen && (
            <ChatSheet data={declineData} chat={chat} onClose={() => setChatOpen(false)} onTalk={() => talk('decline')} />
          )}
        </>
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
      content = (
        <FaceIdScreen
          key={faceIdFor}
          onSuccess={faceIdOk}
          onTalk={() => talk(faceIdFor === 'freeze' ? 'decline' : 'confirm')}
        />
      );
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
        <HandoverScreen
          data={data}
          received={received}
          canMove={data.savings.balance > 0 && !moved}
          onMove={startMove}
          onPayOther={payOther}
          onBack={goBack}
        />
      );
      break;
    case 'frozen':
      content = <FrozenScreen onTalk={() => talk('frozen')} />;
      break;
    case 'settings':
      content = (
        <SettingsScreen
          assistantOn={data.settings.assistant_on}
          alerts={data.settings.alerts}
          onAssistant={setAssistant}
          onAlerts={setAlerts}
          onBack={goBack}
          onTalk={() => talk('settings')}
        />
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
