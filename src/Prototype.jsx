import { useEffect, useMemo, useRef, useState } from 'react';
import PhoneFrame from './components/PhoneFrame.jsx';
import ChatSheet from './components/ChatSheet.jsx';
import { freshData, checkNumbers, availableAfter } from './data.js';
import { useChat, REPLY_MS } from './useChat.js';
import { EXAMPLES, chatMove as chatMoveCopy, decline as declineCopy, done as doneCopy, errors as errorCopy, fix48 as fixCopy, panel as panelCopy } from './copy.js';
import { DEMO_PIN } from './scenarios.js';
import { eur } from './format.js';
import LockScreen from './screens/LockScreen.jsx';
import DeclineScreen from './screens/DeclineScreen.jsx';
import ConfirmScreen, { stepperRange } from './screens/ConfirmScreen.jsx';
import OverdraftConfirmScreen from './screens/OverdraftConfirmScreen.jsx';
import PageStage from './components/PageStage.jsx';
import { cssMs, OfflineBanner } from './components/Motion.jsx';
import FaceIdScreen from './screens/FaceIdScreen.jsx';
import PinScreen from './screens/PinScreen.jsx';
import TransactionsScreen from './screens/TransactionsScreen.jsx';
import DoneScreen from './screens/DoneScreen.jsx';
import PayOtherScreen from './screens/PayOtherScreen.jsx';
import HandoverScreen from './screens/HandoverScreen.jsx';
import FrozenScreen from './screens/FrozenScreen.jsx';
import SettingsScreen from './screens/SettingsScreen.jsx';
import SmsScreen from './screens/SmsScreen.jsx';
import ErrorScreen from './screens/ErrorScreen.jsx';
import {
  FraudAskScreen,
  FraudCheckingScreen,
  FraudFrozenScreen,
  RuleOfferScreen,
  RuleActedScreen,
  RulesScreen,
} from './screens/BackupScreens.jsx';
import { backup as backupCopy, extraScenarios as extraCopy, pass46 as passCopy, shownNames } from './copy.js';

const DAYS = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };

// "Sat 11:42" -> { day: "Saturday", time: "11:42" }
function splitTime(stamp) {
  const [day, time] = stamp.split(' ');
  return { day: DAYS[day] || day, time };
}

const cents = (n) => Math.round(n * 100);

// Money moves only here, and only after Face ID (or the PIN fallback).
// The overdraft lends the same amount into Current; Savings is untouched.
function moveIn(d, amount, from) {
  const next = structuredClone(d);
  next.current.balance = (cents(d.current.balance) + cents(amount)) / 100;
  next.current.available = (cents(d.current.available) + cents(amount)) / 100;
  if (from === 'savings') next.savings.balance = (cents(d.savings.balance) - cents(amount)) / 100;
  return next;
}

// Names for "What Ama was shown" on the handover screen.
const SHOWN = shownNames; // screen names on the handover card (copy.js)

// The phone. Remounted (by key) for every scenario, so each starts clean.
// `assistantOn` and `eligible` come from the demo panel switches.
// `offline` (E3) and `dataDown` (E5) come from the panel's Errors tab.
export default function Prototype({
  scenario,
  assistantOn,
  eligible,
  offline = false,
  dataDown = false,
  onAssistant,
  events,
  onChat,
  reserveWidth,
}) {
  const [baseData, setData] = useState(() => {
    const d = freshData();
    scenario.setup?.(d);
    return d;
  });
  // The panel switches are the source of truth for these two settings.
  const data = useMemo(
    () => ({
      ...baseData,
      overdraft: { ...baseData.overdraft, eligible },
      settings: { ...baseData.settings, assistant_on: assistantOn },
    }),
    [baseData, eligible, assistantOn]
  );

  const [screen, setScreen] = useState(scenario.start);
  const [amount, setAmount] = useState(() => stepperRange(freshData()).min);
  const [moved, setMoved] = useState(null); // { amount, before, via } after money moved
  const [notice, setNotice] = useState(null);
  const [lockNotice, setLockNotice] = useState(null);
  const [offerAsked, setOfferAsked] = useState(false);
  // In-chat fix (decision 55): the confirm card's message id, and whether the
  // top-up offer was answered (asked once per session).
  const [chatCard, setChatCard] = useState(null);
  const [topUpAsked, setTopUpAsked] = useState(false);
  const [chatCardVia, setChatCardVia] = useState('savings'); // 'savings' | 'overdraft'
  const [ruleFrom, setRuleFrom] = useState(null); // 'chat' when the rule is set up from the chat
  const [ruleCard, setRuleCard] = useState(null); // the in-chat rule card's message id (decision 56)
  const [lowBalanceAlert, setLowBalanceAlert] = useState(false);
  const [backStack, setBackStack] = useState([]);
  const [navBack, setNavBack] = useState(false); // the last screen change was a step back
  const [scanning, setScanning] = useState(false); // Face ID overlay on the current screen
  const [movePhase, setMovePhase] = useState(null); // Confirm button: null | 'moving' | 'moved'
  const [chatOpen, setChatOpen] = useState(false);
  const [faceIdFor, setFaceIdFor] = useState('move'); // 'move' | 'overdraft' | 'freeze'
  const [faceIdRun, setFaceIdRun] = useState(0); // remounts Face ID for each attempt
  const [faceIdFailsLeft, setFaceIdFailsLeft] = useState(scenario.faceIdFails ? 1 : 0);
  const [wrongPins, setWrongPins] = useState(0);
  const [pinFrom, setPinFrom] = useState('confirm'); // the screen that asked (PIN Cancel goes back to it)
  const [transferFailsLeft, setTransferFailsLeft] = useState(scenario.transferFails ? 1 : 0);
  // Backup G: the top-up rule and its automatic moves.
  const [ruleLimit, setRuleLimit] = useState(backupCopy.ruleLimits[0]);
  const [ruleOn, setRuleOn] = useState(false);
  const [ruleMoves, setRuleMoves] = useState([]);
  const [ruleUndone, setRuleUndone] = useState(false);
  const [shown, setShown] = useState(() =>
    scenario.start === 'sms' ? ['SMS'] : scenario.start === 'decline' ? ['Push', 'Decline screen'] : ['Push']
  );

  const { day, time } = useMemo(() => splitTime(data.payment.time), [data.payment.time]);

  const problems = checkNumbers(freshData());
  if (problems.length) console.warn('Clarium data does not add up:', problems);

  // The decline happens when the scenario starts.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return; // React dev mode runs effects twice
    started.current = true;
    if (scenario.start === 'goffer') return; // G starts after a fix, not with a decline
    events.log('decline_shown', scenario.start === 'sms' ? 'sms' : 'push');
  }, [events, scenario.start]);

  const go = (next, force = false, back = false) => {
    // After money has moved (and isn't undone), only Undo leads back to the decline.
    if (next === 'decline' && moved && !force) next = 'done';
    setNavBack(back);
    setScanning(false);
    setMovePhase(null);
    setScreen(next);
    const name = SHOWN[next];
    if (name) setShown((list) => (list[list.length - 1] === name ? list : [...list, name]));
  };
  const goFrom = (from, next) => {
    setBackStack((stack) => [...stack, from]);
    go(next);
  };
  const goBack = () => {
    const prev = backStack[backStack.length - 1] || 'decline';
    setBackStack((stack) => stack.slice(0, -1));
    go(prev, false, true);
  };

  const openDecline = (via) => {
    events.log('push_opened', via);
    setNotice(null);
    go('decline');
  };

  const startMove = () => {
    events.log('fix_tapped', 'move');
    setNotice(null);
    setChatOpen(false);
    if (dataDown) setAmount(stepperRange(data, true).start);
    go('confirm');
  };

  // The Move chip in the chat: a confirm card in the conversation, built from
  // the same parts and rules as the Confirm screen. Nothing moves until Face ID.
  const startMoveInChat = () => {
    events.log('fix_tapped', 'move (chat)');
    setChatCardVia('savings');
    setNotice(null);
    const amt = stepperRange(data).start;
    setAmount(amt);
    chat.setQuick([]);
    setChatCard(chat.add({ kind: 'confirm', amount: amt, state: 'open' }));
  };
  // Use your overdraft, from the details card in the chat (decision 59): the
  // same kind of Clarium card, with the cost first. Never first, never pre-selected.
  const startOverdraftInChat = (detailsId) => {
    events.log('fix_tapped', 'overdraft (chat)');
    chat.update(detailsId, { used: true });
    chat.setQuick([]);
    setChatCardVia('overdraft');
    setChatCard(chat.add({ kind: 'confirm', via: 'overdraft', amount: data.suggested_move, state: 'open' }));
  };
  const chatCardAction = (what, id) => {
    const od = chatCardVia === 'overdraft';
    if (what === 'od') startOverdraftInChat(id);
    else if (what === 'confirm' || what === 'retry') scanFor(od ? 'chatod' : 'chatmove');
    else if (what === 'cancel') {
      chat.update(chatCard, { state: 'cancelled' });
      chat.setQuick(od ? ['payOther', 'person'] : ['move', 'payOther', 'person']);
    } else if (what === 'change') {
      chat.update(chatCard, { state: 'handed' });
      setChatOpen(false);
      go('confirm');
    } else if (what === 'talk') talk('decline');
  };
  // The money moved inside the chat: the card closes, Clarium (not the AI)
  // says what happened, then the assistant asks once about automatic top-ups.
  const chatMoved = () => {
    const via = chatCardVia;
    const amt = via === 'overdraft' ? data.suggested_move : amount;
    const before = baseData;
    setData(moveIn(baseData, amt, via));
    setMoved({ amount: amt, before, via, source: 'chat' });
    events.log('fix_done', `${via === 'overdraft' ? 'overdraft' : 'move'} (chat)`);
    if (via === 'overdraft') events.log('overdraft_used');
    events.log('retry_success', 'simulated');
    chat.update(chatCard, { state: 'done' });
    chat.add({
      kind: 'moved',
      via,
      amount: amt,
      available: availableAfter(before, amt),
      undone: false,
      trace: { action: via === 'overdraft' ? panelCopy.traceChatOverdraft(amt) : panelCopy.traceChatMove(amt) },
    });
    // Automatic top-ups move from Savings, so they're offered only after a move from Savings.
    if (via === 'savings' && !topUpAsked && assistantOn) {
      setTimeout(() => {
        events.log('auto_topup_offered');
        const limit = backupCopy.ruleLimits[1];
        chat.add({
          kind: 'assistant',
          replyId: 'Offer',
          intent: 'autoTopUp',
          text: chatMoveCopy.offer(limit),
          feedback: null,
          trace: {
            intent: 'none (offered after a successful move)',
            context: `moved ${eur(amt)} with Face ID · savings ${eur(before.savings.balance - amt)}`,
            guidance: 'ask once; never pre-selected',
            action: `none until she sets the rule (Face ID); then only up to ${eur(limit)}`,
            escalation: 'none',
            checks: 'only after a successful move ✓ · assistant on ✓ · asked once ✓',
          },
        });
        chat.setQuick(['setUpTopUp', 'notNowTopUp']);
      }, REPLY_MS);
    }
  };
  const chatUndo = (id) => {
    events.log('undo');
    setData(moved.before);
    chat.update(id, { undone: true });
    chat.add({ kind: 'system', text: doneCopy.afterUndo(moved.amount) });
    setNotice(doneCopy.afterUndo(moved.amount));
    setMoved(null);
    chat.setQuick(['move', 'payOther', 'person']);
  };
  const topUp = (yes) => {
    setTopUpAsked(true);
    if (!yes) {
      events.log('auto_topup_declined');
      return;
    }
    events.log('auto_topup_accepted');
    chat.setQuick([]);
    setRuleLimit(backupCopy.ruleLimits[1]);
    setRuleFrom('chat');
    // Set up inside the chat (decision 56): a Clarium card, not a new page.
    setRuleCard(chat.add({ kind: 'rule', state: 'open' }));
  };
  const ruleCardAction = (what, v) => {
    if (what === 'limit') setRuleLimit(v);
    else if (what === 'confirm') scanFor('rule');
    else if (what === 'notNow') {
      chat.update(ruleCard, { state: 'declined' });
      setRuleFrom(null);
      events.log('auto_topup_declined');
    }
  };
  // The rule was saved (or not) from the chat.
  const backToChat = (saved) => {
    setRuleFrom(null);
    if (saved) {
      chat.update(ruleCard, { state: 'done', limit: ruleLimit });
      chat.add({
        kind: 'assistant',
        replyId: 'Rule set',
        intent: 'autoTopUp',
        text: chatMoveCopy.ruleDone(ruleLimit),
        feedback: null,
        trace: {
          intent: 'none (rule saved by Ama with Face ID)',
          context: `limit ${eur(ruleLimit)} · from Savings`,
          guidance: 'say what the rule will do, and that she will be told',
          action: `rule on: up to ${eur(ruleLimit)}, never from credit`,
          escalation: 'none',
          checks: 'set by Ama ✓ · Face ID ✓ · can be turned off in Settings ✓',
        },
      });
    } else events.log('auto_topup_declined');
    setScanning(false);
    if (screen !== 'decline') go('decline', true, true); // back from the PIN screen
  };

  const startOverdraft = () => {
    events.log('fix_tapped', 'overdraft');
    setChatOpen(false);
    go('odconfirm');
  };

  const scanFor = (what) => {
    setFaceIdFor(what);
    setFaceIdRun((n) => n + 1);
    setScanning(true);
    setShown((list) => (list[list.length - 1] === SHOWN.faceid ? list : [...list, SHOWN.faceid]));
  };

  // Face ID (or the correct PIN) confirmed: do what it was for.
  const verified = () => {
    if (faceIdFor === 'chatmove' || faceIdFor === 'chatod') {
      setScanning(false);
      if (screen !== 'decline') go('decline', true, true); // back from the PIN screen
      if (transferFailsLeft > 0) {
        setTransferFailsLeft((n) => n - 1);
        events.log('fix_failed', `${faceIdFor === 'chatod' ? 'overdraft' : 'move'} (chat)`);
        events.log('error_shown', 'E1');
        chat.update(chatCard, { state: 'failed' });
        return;
      }
      chatMoved();
      return;
    }
    if (faceIdFor === 'rule' && ruleFrom === 'chat') {
      setRuleOn(true);
      backToChat(true);
      return;
    }
    if (faceIdFor === 'fraudYes') {
      go('fchecking'); // the risk rules decide, not the AI
      return;
    }
    if (faceIdFor === 'rule') {
      setRuleOn(true);
      // Next time she's short at a till: the rule acts, within its limit.
      const amt = Math.min(ruleLimit, data.suggested_move);
      setRuleMoves([{ time: data.payment.time, merchant: data.payment.merchant, payment: data.payment.amount, amount: amt }]);
      go('glock');
      return;
    }
    if (faceIdFor === 'freeze') {
      events.log('card_frozen');
      go('frozen');
      return;
    }
    if (transferFailsLeft > 0) {
      setTransferFailsLeft((n) => n - 1);
      events.log('fix_failed', faceIdFor);
      events.log('error_shown', 'E1');
      go('e1');
      return;
    }
    const via = faceIdFor === 'overdraft' ? 'overdraft' : 'savings';
    const amt = via === 'overdraft' ? data.suggested_move : amount;
    const before = baseData;
    setData(moveIn(baseData, amt, via));
    setMoved({ amount: amt, before, via, at: Date.now() });
    events.log('fix_done', faceIdFor);
    if (via === 'overdraft') events.log('overdraft_used');
    go('done');
    events.log('retry_success', 'simulated');
  };

  // On Confirm, after Face ID the button says what's happening: "Moving…",
  // then "€25 moved" (text states swap), then Done. Each step is short, so
  // the fix is never held up. A failed transfer goes straight to E1.
  const faceIdOk = () => {
    events.log('faceid_ok');
    // Screen 2 (Confirm): Face ID, then straight to Done (decision 61).
    if (screen !== 'odconfirm') {
      verified();
      return;
    }
    setScanning(false);
    setMovePhase('moving');
    const step = cssMs('--text-swap-dur', 150) * 2 + 250; // each state readable for a moment
    setTimeout(() => {
      if (transferFailsLeft > 0) {
        verified();
        return;
      }
      setMovePhase('moved');
      setTimeout(verified, step + 100);
    }, step);
  };
  const faceIdFail = () => {
    events.log('faceid_fail', 'face');
    setFaceIdFailsLeft((n) => n - 1);
    setPinFrom(screen);
    go('pin');
  };
  const pinOk = () => {
    events.log('faceid_ok', 'pin');
    verified();
  };
  const pinWrong = () => {
    events.log('faceid_fail', 'pin');
    const n = wrongPins + 1;
    setWrongPins(n);
    if (n >= 3) {
      events.log('error_shown', 'E2');
      go('e2');
    }
  };

  const undo = () => {
    events.log('undo');
    setData(moved.before);
    setNotice(doneCopy.afterUndo(moved.amount));
    setMoved(null);
    go('decline', true, true);
  };

  const payOther = () => {
    events.log('fix_tapped', 'pay_another_way');
    setChatOpen(false);
    goFrom(screen === 'payother' ? 'decline' : screen, 'payother');
  };

  const talk = (from, via = 'talk_to_us') => {
    events.log('handover_started', via);
    goFrom(from, 'handover');
  };

  const freeze = () => {
    setChatOpen(false);
    scanFor('freeze');
  };

  const answerOffer = (yes) => {
    setOfferAsked(true);
    setLowBalanceAlert(yes);
  };

  // E4 (scenario 8): "Try again" → lock screen, "Try your card at the till again."
  const tryAtTill = () => {
    setLockNotice(declineCopy.tryAtTill);
    go('lock');
  };

  // The decline screen and the chat describe the decline as it happened.
  const declineData = moved ? { ...moved.before, overdraft: data.overdraft, settings: data.settings } : data;

  // Errors the decline screen and banner show, logged once each time they appear.
  const shownErrors = useRef({});
  const logError = (code, on) => {
    if (on && !shownErrors.current[code]) events.log('error_shown', code);
    shownErrors.current[code] = on;
  };
  useEffect(() => logError('E3', offline), [offline]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onDecline = screen === 'decline';
    logError('E4', onDecline && Boolean(scenario.reasonUnknown));
    logError('E5', onDecline && dataDown && !scenario.reasonUnknown && !moved);
  }, [screen, dataDown]); // eslint-disable-line react-hooks/exhaustive-deps

  const chat = useChat({
    mode: scenario.reasonUnknown ? 'reasonUnknown' : dataDown ? 'dataDown' : null,
    data: declineData,
    events,
    actions: {
      startMove,
      startMoveInChat,
      topUp,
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

  // Report the chat to the page, for the logic trace cards.
  useEffect(() => {
    onChat?.(chat.messages);
  }, [chat.messages, onChat]);

  const openChat = () => {
    if (!assistantOn) return;
    chat.open();
    setChatOpen(true);
    setShown((list) => (list[list.length - 1] === SHOWN.chat ? list : [...list, SHOWN.chat]));
  };

  // Assistant switched off (panel or Settings): the chat closes.
  useEffect(() => {
    if (!assistantOn) setChatOpen(false);
  }, [assistantOn]);

  // Scenarios 3, 4, 5: open the chat and send their messages, one after another.
  const autoSent = useRef(false);
  useEffect(() => {
    if (autoSent.current || !scenario.chat || !assistantOn) return;
    autoSent.current = true;
    openChat();
    scenario.chat.forEach((text, i) => {
      setTimeout(() => chat.send(text), 400 + i * (REPLY_MS + 1100));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setAlerts = (value) => setData((d) => ({ ...d, settings: { ...d.settings, alerts: value } }));

  const received = useMemo(() => {
    const chatLines = chat.messages
      .filter((m) => m.kind === 'user' || m.kind === 'assistant')
      .map((m) => ({ who: m.kind, text: m.text }));
    // In plain words, each once (decision 46): never raw event names.
    const tried = [
      ...new Set(
        events
          .entries()
          .map((e) => passCopy.tried[`${e.name}:${e.detail}`] || passCopy.tried[e.name])
          .filter(Boolean)
      ),
    ];
    const lastUser = [...chat.messages].reverse().find((m) => m.kind === 'user');
    return {
      reason: scenario.reasonUnknown ? '' : scenario.gamblingBlock ? extraCopy.blockTitle : declineCopy.title,
      shown: [...new Set(shown)], // each screen once
      chat: chatLines,
      tried,
      wants: lastUser ? `"${lastUser.text}"` : `"${declineCopy.talk}"`,
    };
    // events.entries() changes as events are logged; screen changes re-run this
  }, [chat.messages, shown, events, screen, scenario.reasonUnknown]);

  let content;
  switch (screen) {
    case 'lock':
      content = <LockScreen data={data} day={day} time={time} notice={lockNotice} onOpen={() => openDecline()} />;
      break;
    case 'fpush':
      content = (
        <LockScreen data={data} day={day} time={time} pushText={backupCopy.fraudAsk(data)} onOpen={() => {
          events.log('push_opened');
          go('fask');
        }} />
      );
      break;
    case 'fask':
      content = (
        <FraudAskScreen
          data={data}
          onYes={() => scanFor('fraudYes')}
          onNo={() => {
            events.log('card_frozen');
            go('ffrozen');
          }}
          onTalk={() => talk('fask')}
          onClose={() => go('gnone', false, true)}
        />
      );
      break;
    case 'fchecking':
      content = <FraudCheckingScreen onTalk={() => talk('fchecking')} onClose={() => go('gnone', false, true)} />;
      break;
    case 'ffrozen':
      content = <FraudFrozenScreen onTalk={() => talk('ffrozen')} onClose={() => go('gnone', false, true)} />;
      break;
    case 'goffer':
      content = (
        <RuleOfferScreen
          limit={ruleLimit}
          onLimit={setRuleLimit}
          onConfirm={() => scanFor('rule')}
          onNotNow={() => (ruleFrom === 'chat' ? backToChat(false) : go('gnone'))}
          onTalk={() => talk('goffer')}
          onClose={() => (ruleFrom === 'chat' ? backToChat(false) : go('gnone', false, true))}
        />
      );
      break;
    case 'gnone':
      content = <LockScreen data={data} day={day} time={time} showPush={false} />;
      break;
    case 'glock':
      content = (
        <LockScreen
          data={data}
          day={day}
          time={time}
          pushText={backupCopy.ruleActed(data, ruleMoves[0]?.amount ?? data.suggested_move)}
          onOpen={() => go('gacted')}
        />
      );
      break;
    case 'gacted':
      content = (
        <RuleActedScreen
          data={data}
          amount={ruleMoves[0]?.amount ?? data.suggested_move}
          undone={ruleUndone}
          onUndo={() => {
            events.log('undo');
            setRuleUndone(true);
          }}
          onChange={() => goFrom('gacted', 'grules')}
          onTalk={() => talk('gacted')}
          onClose={() => go('gnone', false, true)}
        />
      );
      break;
    case 'grules':
      content = (
        <RulesScreen
          data={data}
          on={ruleOn}
          limit={ruleLimit}
          moves={ruleUndone ? [] : ruleMoves}
          onToggle={setRuleOn}
          onBack={goBack}
          onTalk={() => talk('grules')}
        />
      );
      break;
    case 'sms':
      content = <SmsScreen data={data} onLink={() => openDecline('sms')} />;
      break;
    case 'decline':
      content = (
        <>
          <DeclineScreen
            data={declineData}
            notice={notice}
            assistantOn={assistantOn}
            reasonUnknown={scenario.reasonUnknown}
            dataDown={dataDown}
            gamblingBlock={scenario.gamblingBlock}
            repeatedShortfalls={scenario.repeatedShortfalls}
            onMove={startMove}
            onOverdraft={startOverdraft}
            onPayOther={payOther}
            onAsk={openChat}
            onTalk={() => talk('decline')}
            onTryAgain={tryAtTill}
            onSettings={() => goFrom('decline', 'settings')}
            onBack={() => go('transactions', false, true)}
            inert={chatOpen}
          />
          {chatOpen && (
            <ChatSheet
              data={declineData}
              chat={chat}
              onClose={() => {
                setChatOpen(false);
                // After a move in the chat, closing it shows where things stand: Done.
                if (moved?.source === 'chat') go('done');
              }}
              onTalk={() => talk('decline')}
              onCard={chatCardAction}
              onUndo={chatUndo}
              onRule={ruleCardAction}
              ruleLimit={ruleLimit}
              scanning={scanning}
            />
          )}
        </>
      );
      break;
    case 'transactions':
      content = (
        <TransactionsScreen
          data={declineData}
          moved={moved}
          onOpen={() => go('decline')}
          onSettings={() => goFrom('transactions', 'settings')}
          onTalk={() => talk('transactions')}
        />
      );
      break;
    case 'confirm':
      content = (
        <ConfirmScreen
          data={data}
          amount={amount}
          setAmount={setAmount}
          onConfirm={() => scanFor('move')}
          onBack={() => go('decline', false, true)}
          onTalk={() => talk('confirm')}
          dataDown={dataDown}
        />
      );
      break;
    case 'odconfirm':
      content = (
        <OverdraftConfirmScreen
          data={data}
          onConfirm={() => scanFor('overdraft')}
          onBack={() => go('decline', false, true)}
          phase={movePhase}
          onTalk={() => talk('odconfirm')}
        />
      );
      break;
    case 'pin':
      content = (
        <PinScreen
          pin={DEMO_PIN}
          onOk={pinOk}
          onWrong={pinWrong}
          purpose={faceIdFor === 'move' || faceIdFor === 'chatmove' ? fixCopy.pinFor.move(amount) : faceIdFor === 'chatod' ? fixCopy.pinFor.overdraft : fixCopy.pinFor[faceIdFor]}
          triesLeft={3 - wrongPins}
          onCancel={() => go(pinFrom, false, true)}
          onTalk={() => talk(faceIdFor === 'overdraft' ? 'odconfirm' : faceIdFor === 'freeze' ? 'decline' : 'confirm')}
        />
      );
      break;
    case 'e1':
      content = (
        <ErrorScreen
          code="E1"
          onTryAgain={() => scanFor(faceIdFor)}
          onPayOther={payOther}
          onTalk={() => talk('e1')}
          onBack={() => go(faceIdFor === 'overdraft' ? 'odconfirm' : 'confirm', false, true)}
        />
      );
      break;
    case 'e2':
      content = <ErrorScreen code="E2" onTalk={() => talk('e2')} onClose={() => go('transactions', false, true)} />;
      break;
    case 'done':
      content = (
        <DoneScreen
          amount={moved.amount}
          available={dataDown ? null : availableAfter(moved.before, moved.amount)}
          availableBefore={moved.before.current.available}
          viaOverdraft={moved.via === 'overdraft'}
          showOffer={moved?.source !== 'chat'}
          offerAnswered={offerAsked}
          headsUp={lowBalanceAlert}
          onHeadsUp={setLowBalanceAlert}
          onOffer={answerOffer}
          onUndo={undo}
          undoUntil={(moved.at ?? Date.now()) + EXAMPLES.undoMinutes * 60000}
          onDone={() => go('transactions', false, true)}
          onTalk={() => talk('done')}
          onClose={() => go('transactions', false, true)}
        />
      );
      break;
    case 'payother':
      content = (
        <PayOtherScreen data={declineData} showOffer offerAnswered={offerAsked} headsUp={lowBalanceAlert} onHeadsUp={setLowBalanceAlert} onOffer={answerOffer} onBack={goBack} onClose={() => go('transactions', false, true)} onTalk={() => talk('payother')} />
      );
      break;
    case 'handover':
      content = (
        <HandoverScreen
          data={declineData}
          received={received}
          canMove={data.savings.balance > 0 && !moved && !scenario.reasonUnknown && !scenario.gamblingBlock}
          dataDown={dataDown}
          onMove={startMove}
          onPayOther={payOther}
          onBack={goBack}
        />
      );
      break;
    case 'frozen':
      content = <FrozenScreen onTalk={() => talk('frozen')} onClose={() => go('transactions', false, true)} />;
      break;
    case 'settings':
      content = (
        <SettingsScreen
          assistantOn={assistantOn}
          alerts={data.settings.alerts}
          onAssistant={onAssistant}
          onAlerts={setAlerts}
          headsUp={lowBalanceAlert}
          onHeadsUp={setLowBalanceAlert}
          onBack={goBack}
          onTalk={() => talk('settings')}
        />
      );
      break;
    default:
      content = null;
  }

  const dark = scanning || ['lock', 'pin', 'fpush', 'glock', 'gnone'].includes(screen);
  return (
    <div className="phone-slot" data-low-balance-alert={lowBalanceAlert ? 'on' : 'off'} data-screen={screen}>
      <PhoneFrame
        time={time}
        darkStatus={dark}
        reserveWidth={reserveWidth}
        banner={
          offline ? <OfflineBanner text={errorCopy.E3} /> : null
        }
      >
        <PageStage screenKey={screen} back={navBack} inert={scanning}>
          {content}
        </PageStage>
        {scanning && (
          <FaceIdScreen
            key={faceIdRun}
            fail={faceIdFailsLeft > 0}
            onSuccess={faceIdOk}
            onFail={faceIdFail}
            onTalk={() => talk(screen)}
          />
        )}
      </PhoneFrame>
    </div>
  );
}
