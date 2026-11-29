import { useCallback, useEffect, useRef, useState } from 'react';
import { matchIntent, buildReply, BUTTON_REPLIES } from './chatRules.js';
import { chat as chatCopy, chatButtons } from './copy.js';

export const THINK_MS = 900; // each thinking line: long enough to read (decision 60)
export const REPLY_MS = 250; // pause before a reply with no thinking line
export const THEN_MS = 1200; // time to read a reply before its "Then" happens

const OPENING_BUTTONS = ['why', 'cost', 'person'];

// Button label for an id (some labels use the data).
export function buttonLabel(id, d) {
  const l = chatButtons[id];
  return typeof l === 'function' ? l(d) : l;
}

let nextId = 1;
const msg = (m) => ({ id: nextId++, at: Date.now(), ...m });

// Chat state and behaviour. `actions` are the app's own moves:
// startMove, payOther, handover, freeze. Money never moves from here.
// `mode`: null, 'reasonUnknown' (E4, scenario 8) or 'dataDown' (E5).
export function useChat({ data, events, actions, mode = null }) {
  const [messages, setMessages] = useState([]);
  const [quick, setQuick] = useState(OPENING_BUTTONS);
  const [thinking, setThinking] = useState(null); // current thinking line key
  const [busy, setBusy] = useState(false);
  const unclear = useRef(0);
  const timers = useRef([]);
  const dataRef = useRef(data);
  dataRef.current = data;
  const actionsRef = useRef(actions);
  actionsRef.current = actions;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const push = (m) => setMessages((list) => [...list, msg(m)]);

  const open = useCallback(() => {
    events.log('chat_opened');
    setMessages((list) => (list.length ? list : [msg({ kind: 'opening', text: chatCopy.opening(dataRef.current) })]));
  }, [events]);

  const reset = useCallback(() => {
    clearTimers();
    setMessages([]);
    setQuick(OPENING_BUTTONS);
    setThinking(null);
    setBusy(false);
    unclear.current = 0;
  }, []);

  // Show thinking lines, then the reply, then do its "Then".
  const respond = (match, said) => {
    // Test-only (dev builds): the browser test can force the next reply's text,
    // to prove a wrong number is blocked and the trace shows why.
    let forced;
    if (import.meta.env?.DEV && typeof window !== 'undefined' && window.__clariumForceText) {
      forced = window.__clariumForceText;
      window.__clariumForceText = null;
    }
    const r = buildReply(match, dataRef.current, said, forced);
    events.log('intent', match.intent);
    setBusy(true);
    let t = 0;
    r.thinking.forEach((line) => {
      later(() => setThinking(line), t);
      t += THINK_MS;
    });
    if (!r.thinking.length) t = REPLY_MS;
    later(() => {
      setThinking(null);
      push({ kind: 'assistant', replyId: r.id, intent: r.intent, text: r.text, trace: r.trace, feedback: null });
      if (r.buttons.length) setQuick(r.buttons);
      setBusy(false);
    }, t);
    if (r.then) later(() => actionsRef.current.then(r.then), t + THEN_MS);
  };

  const send = (text) => {
    const said = text.trim();
    if (!said || busy) return;
    push({ kind: 'user', text: said });
    const m = matchIntent(said, unclear.current, modeRef.current);
    unclear.current = m.intent === 'unclear' || m.intent === 'unclearAgain' ? unclear.current + 1 : 0;
    respond(m, said);
  };

  // Quick replies go straight to their action (decision 9).
  const button = (id) => {
    if (busy) return;
    const d = dataRef.current;
    const label = buttonLabel(id, d);
    const a = actionsRef.current;
    if (BUTTON_REPLIES[id]) {
      push({ kind: 'user', text: label });
      unclear.current = id === 'somethingElse' ? 1 : 0;
      const m = modeRef.current;
      // When the reason or the balance is unknown, a question button gets
      // C14 / C13 too; only "Talk to a person" keeps its own reply.
      if (m && id !== 'person') {
        respond(m === 'reasonUnknown' ? { intent: 'reasonUnknown', reply: 'C14', mode: m } : { intent: 'dataDown', reply: 'C13', mode: m }, label);
      } else respond(BUTTON_REPLIES[id], label);
      return;
    }
    unclear.current = 0;
    switch (id) {
      case 'move':
      case 'moveFree':
        // The fix happens where she asked: a confirm card in the chat (decision 55).
        a.startMoveInChat();
        break;
      case 'moveMoney':
        a.startMove();
        break;
      case 'setUpTopUp':
        a.topUp(true);
        break;
      case 'notNowTopUp':
        push({ kind: 'user', text: label });
        setQuick([]);
        a.topUp(false);
        break;
      case 'fixNow':
        if (d.savings.balance <= 0) {
          push({ kind: 'user', text: label });
          respond({ intent: 'fix', reply: 'C2' }, label);
        } else a.startMove();
        break;
      case 'payOther':
        a.payOther();
        break;
      case 'showPending':
        push({ kind: 'user', text: label });
        push({ kind: 'pending' });
        break;
      case 'overdraftDetails':
        if (!d.overdraft.eligible) return; // never offered then; guard anyway
        events.log('overdraft_viewed');
        push({ kind: 'user', text: label });
        push({ kind: 'overdraft' });
        // Shown once: the button leaves the quick replies.
        setQuick((q) => q.filter((b) => b !== 'overdraftDetails'));
        break;
      case 'person':
        a.handover('person');
        break;
      case 'freeze':
        a.freeze();
        break;
      case 'itWasMe':
        // Nothing frozen: back to the decline screen.
        events.log('intent', 'fraud_cancelled');
        a.closeChat();
        break;
      default:
        break;
    }
  };

  const feedback = (id, yes) => {
    events.log(yes ? 'helpful_yes' : 'helpful_no');
    setMessages((list) =>
      list.map((m) =>
        m.id === id ? { ...m, feedback: yes ? 'yes' : 'no', trace: { ...m.trace, feedback: yes ? 'yes' : 'no' } } : m
      )
    );
  };

  // After No: the optional reason. It's added to the helpful_no event already
  // logged, and to the trace (decision 43).
  const feedbackTag = (id, tag) => {
    events.amend('helpful_no', tag);
    setMessages((list) =>
      list.map((m) => (m.id === id ? { ...m, feedbackTag: tag, trace: { ...m.trace, feedback: `no: ${tag}` } } : m))
    );
  };

  // For the app's own moves in the chat (decision 55): add a message, change
  // one (the confirm card's state), set the quick replies.
  const update = (id, patch) => setMessages((list) => list.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  const add = (m) => {
    const made = msg(m);
    setMessages((list) => [...list, made]);
    return made.id;
  };
  return { messages, quick, thinking, busy, open, reset, send, button, feedback, feedbackTag, add, update, setQuick };
}
