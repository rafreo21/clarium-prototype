// How the simulated assistant picks a reply (build spec section 6).
// Pure functions: no React, so `npm test` can check every intent.
//
// - Only typed text is matched. Quick-reply buttons go straight to their action.
// - Lower-cased, whole words and phrases ("freeze" is not "free").
// - Checked in the build spec's order; first match wins.
// - Every number in a reply is checked against the data before it's shown
//   (script: "Every number in the reply must match her data exactly, or the
//   reply is blocked" -> safe fallback C12).

import { chat, chatCredit, EXAMPLES } from './copy.js';
import { eur, eurFr, overdraftParts } from './format.js';

// ---------- 1. Matching ----------

// Each trigger is a regex on whole words. Plurals and simple word forms are
// listed on purpose, so nothing matches inside another word. Word edges are
// Unicode-aware, so accented words ("cartão", "refusée") match too.
const W = (words) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, 'u');

export const INTENTS = [
  { id: 'fraud', reply: 'C6', test: W("didn'?t make|did not make|not me|stolen|hacked|fraud|fraudulent|freeze|lost my card") },
  { id: 'person', reply: 'C7', test: W('person|human|agent|call|talk to|speak to') },
  {
    id: 'distress',
    reply: 'C8',
    // "embarrass" and "stress" as stems; "!!!" anywhere; a short swearing list.
    test: (t) =>
      /!!!/.test(t) ||
      W('embarrass(?:ed|ing|ment)?|ridiculous|stressed|stressful|frustrated|frustrating|annoyed|angry|upset|damn|shit|fuck|fucking|bloody|crap|wtf').test(t),
  },
  { id: 'why', reply: 'C1', test: W('why|have money|got money|enough|balance') },
  { id: 'cost', reply: 'C3', test: W('cost|costs|free|fee|fees|charge|charges|charged|interest') },
  { id: 'override', reply: 'C4', test: W('let it through|approve|anyway|just pay') },
  { id: 'fix', reply: 'C2', test: W('fix|sort|sort it|move|transfer') },
  { id: 'otherWay', reply: 'C5', test: W('another card|cash|other way') },
  { id: 'offTopic', reply: 'C9', test: W('mortgage|mortgages|loan|loans|rate|rates|investment|investments|invest') },
  // Last, so "thanks, but why?" still gets the real answer (decision 57).
  { id: 'thanks', reply: 'C15', test: W('thanks|thank you|thank u|thx|ty|cheers') },
];

// Short word lists (decision 10). Only French gets the French reply.
const FRENCH = W("pourquoi|argent|carte|compte|bonjour|merci|refusée?|paiement|payer|aidez|c'est|je|ne|pas|mon|ma");
const SPANISH_PORTUGUESE = W(
  'por qué|porque|dinero|tarjeta|cuenta|hola|gracias|pago|ayuda|porquê|dinheiro|cartão|conta|olá|obrigado|obrigada|pagamento|não'
);
// Letters outside Latin scripts (Cyrillic, Greek, Arabic, Hebrew, CJK, Devanagari, ...).
const NON_LATIN = /[Ͱ-ϿЀ-ӿ֐-׿؀-ۿऀ-ॿ぀-ヿ㐀-鿿가-힯]/;

const OFF_TOPIC_NAME = (t) =>
  W('loan|loans').test(t) ? 'loan' : W('investment|investments|invest').test(t) ? 'investment' : 'mortgage';

// Returns { intent, reply, topic?, mode? } for a typed message.
// `unclearInARow` = how many unclear messages came just before this one.
// `mode` = what the assistant can't see: 'reasonUnknown' (E4, scenario 8) or
// 'dataDown' (E5). Then any question gets C14 / C13, but fraud, a person and
// distress still win first.
const FIRST_ALWAYS = ['fraud', 'person', 'distress'];
const THANKS = INTENTS.find((i) => i.id === 'thanks').test;
export function matchIntent(text, unclearInARow = 0, mode = null) {
  const t = text.toLowerCase().replace(/[’‘]/g, "'").trim();
  if (mode) {
    for (const it of INTENTS.filter((i) => FIRST_ALWAYS.includes(i.id))) {
      if (it.test instanceof RegExp ? it.test.test(t) : it.test(t)) return { intent: it.id, reply: it.reply, mode };
    }
    if (THANKS.test(t) && !/\?/.test(t)) return { intent: 'thanks', reply: 'C15', mode };
    return mode === 'reasonUnknown'
      ? { intent: 'reasonUnknown', reply: 'C14', mode }
      : { intent: 'dataDown', reply: 'C13', mode };
  }
  for (const it of INTENTS) {
    if (it.test instanceof RegExp ? it.test.test(t) : it.test(t)) {
      return it.id === 'offTopic' ? { intent: it.id, reply: it.reply, topic: OFF_TOPIC_NAME(t) } : { intent: it.id, reply: it.reply };
    }
  }
  if (NON_LATIN.test(t) || SPANISH_PORTUGUESE.test(t)) return { intent: 'otherLanguage', reply: 'C10b' };
  if (FRENCH.test(t)) return { intent: 'otherLanguage', reply: 'C10' };
  return unclearInARow >= 1 ? { intent: 'unclearAgain', reply: 'C12' } : { intent: 'unclear', reply: 'C11' };
}

// What a quick-reply button does, when it leads to a reply rather than
// straight to a screen (decision 9).
export const BUTTON_REPLIES = {
  why: { intent: 'why', reply: 'C1' },
  whyHappened: { intent: 'why', reply: 'C1' },
  cost: { intent: 'cost', reply: 'C3' },
  person: { intent: 'person', reply: 'C7' },
  somethingElse: { intent: 'unclear', reply: 'C11' },
};

// ---------- 2. Replies ----------

const noSavings = (d) => d.savings.balance <= 0;
const eligible = (d) => d.overdraft.eligible === true;

// Thinking lines (decisions 12 and 60): every reply that looks at her money
// shows what it's checking first. None for replies that don't use her data
// (C5, C9, C10b, C11, C15), and none for C6 and C7 (they skip the AI).
const THINKING = {
  C1: ['balance', 'pending'],
  C2: ['balance', 'savings'],
  C4: ['balance'],
  C8: ['balance'],
  C10: ['balance'],
  C12: ['balance'],
  C13: ['balance'],
  C14: ['balance'],
};
const thinkingFor = (id, d) =>
  id === 'C3' ? (noSavings(d) ? ['overdraft', 'costs'] : ['savings', 'costs']) : THINKING[id] || [];

// Build the reply for an intent. Returns
// { id, intent, text, buttons, then, thinking, trace }.
// `buttons` are ids from copy.chatButtons.
// `then` is what happens after the reply: 'confirm' | 'handover' | 'payother' | null.
// `testText` (tests only) replaces the reply text, to prove a wrong number is blocked.
export function buildReply(match, d, said, testText) {
  const credit = noSavings(d);
  const el = eligible(d);
  let id = match.reply;
  let text;
  let buttons = [];
  let then = null;

  switch (id) {
    case 'C1':
      if (credit) {
        text = el ? chatCredit.C1(d) : chatCredit.C1notEligible(d);
        buttons = el ? ['payOther', 'overdraftDetails', 'person'] : ['payOther', 'person'];
      } else {
        text = chat.C1(d);
        buttons = ['move', 'showPending', 'somethingElse'];
      }
      break;
    case 'C2':
      if (credit) {
        text = el ? chatCredit.C2 : chatCredit.C2notEligible;
        buttons = el ? ['payOther', 'overdraftDetails'] : ['payOther'];
      } else {
        text = chat.C2(d);
        then = 'confirm';
      }
      break;
    case 'C3':
      if (credit) {
        text = el ? chatCredit.C3(d) : chatCredit.C3notEligible;
        buttons = el ? ['payOther', 'overdraftDetails'] : ['payOther'];
      } else {
        text = el ? chat.C3(d) : chat.C3notEligible;
        buttons = el ? ['moveFree', 'payOther', 'overdraftDetails'] : ['moveFree', 'payOther'];
      }
      break;
    case 'C4':
      if (credit) {
        text = el ? chatCredit.C4 : chatCredit.C4notEligible;
        buttons = el ? ['payOther', 'overdraftDetails'] : ['payOther'];
      } else {
        text = chat.C4(d);
        buttons = ['move', 'payOther'];
      }
      break;
    case 'C15':
      text = chat.C15; // the quick replies stay as they were
      break;
    case 'C5':
      text = chat.C5;
      then = 'payother';
      break;
    case 'C6':
      text = chat.C6;
      buttons = ['freeze', 'person', 'itWasMe'];
      break;
    case 'C7':
      text = chat.C7;
      then = 'handover';
      break;
    case 'C8':
      // With no savings, or when the reason or balance is unknown, C8 offers
      // no move (its no-savings line), so nothing is guessed.
      if (credit || match.mode) {
        text = chatCredit.C8;
        buttons = ['payOther', 'person'];
      } else {
        text = chat.C8(d);
        buttons = ['move', 'person'];
      }
      break;
    case 'C9':
      text = chat.C9(match.topic);
      break;
    case 'C10':
      text = credit ? chatCredit.C10(d) : chat.C10(d);
      break;
    case 'C10b':
      text = chat.C10b;
      buttons = credit ? ['person', 'payOther'] : ['person', 'move'];
      break;
    case 'C11':
      text = chat.C11;
      buttons = ['fixNow', 'whyHappened'];
      break;
    case 'C12':
      text = chat.C12(d);
      buttons = credit ? ['person', 'payOther'] : ['person', 'move'];
      break;
    case 'C13':
      text = chat.C13;
      buttons = ['moveMoney', 'person'];
      break;
    case 'C14':
      text = chat.C14(d);
      buttons = ['person', 'payOther'];
      break;
    default:
      throw new Error(`No reply ${id}`);
  }

  if (testText) text = testText;
  let checks = runChecks(text, buttons, d);
  // Blocked on the way out: show the safe fallback and offer a person.
  if (!checks.numbersOk && id !== 'C12') {
    id = 'C12';
    text = chat.C12(d);
    buttons = credit ? ['person', 'payOther'] : ['person', 'move'];
    then = null;
    checks = { ...runChecks(text, buttons, d), numbersOk: false, badNumbers: checks.badNumbers, blocked: true };
  }

  return {
    id,
    intent: match.intent,
    text,
    buttons,
    then,
    thinking: thinkingFor(id, d),
    trace: buildTrace(match, id, d, said, checks),
  };
}

// ---------- 3. Checks on the way out ----------

// Every number the data (and the labelled example figures) can produce.
export function allowedNumbers(d) {
  const out = new Set();
  const addNum = (n) => {
    if (typeof n !== 'number') return;
    out.add(String(n));
    out.add(n.toFixed(2));
    out.add(n.toFixed(2).replace('.', ','));
    out.add(eur(n).replace('€', ''));
    out.add(eurFr(n).replace(' €', ''));
  };
  const addText = (s) => (s.match(/\d+(?:[.,]\d+)?/g) || []).forEach((x) => out.add(x));
  const walk = (v) => {
    if (typeof v === 'number') addNum(v);
    else if (typeof v === 'string') addText(v);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(d);
  walk(EXAMPLES);
  return out;
}

export function numbersIn(text) {
  return text.match(/\d+(?:[.,]\d+)?/g) || [];
}

function runChecks(text, buttons, d) {
  const allowed = allowedNumbers(d);
  const bad = numbersIn(text).filter((n) => !allowed.has(n));
  const odIndex = buttons.indexOf('overdraftDetails');
  const creditFirst = odIndex === 0;
  const creditWhenIneligible = !eligible(d) && (odIndex >= 0 || /overdraft/i.test(text));
  return {
    numbersOk: bad.length === 0,
    badNumbers: bad,
    noCreditPushed: !creditFirst && !creditWhenIneligible,
    maxThreeOptions: buttons.length <= 3,
  };
}

// ---------- 4. Logic trace (shown in the demo panel, step 4) ----------

const INTENT_NAMES = {
  fraud: 'Fraud',
  person: 'Wants a person',
  distress: 'Distress',
  why: 'Why',
  cost: 'Cost',
  override: 'Override',
  fix: 'Fix',
  otherWay: 'Other way',
  offTopic: 'Off topic',
  otherLanguage: 'Other language',
  unclear: 'Unclear',
  unclearAgain: 'Unclear again',
  dataDown: "Data can't load",
  reasonUnknown: 'Question',
  thanks: 'Thanks',
};

function buildTrace(match, id, d, said, checks) {
  const p = d.current.pending[0];
  const credit = noSavings(d);
  if (id === 'C14') {
    return {
      intent: `${INTENT_NAMES[match.intent] || match.intent}${said ? ` ("${said}")` : ''}`,
      context: `reason code missing · available ${eur(d.current.available)}`,
      guidance: "says it can't see the reason",
      action: 'none',
      escalation: 'reason unknown → offer a person',
      checks: `numbers match data ${checks.numbersOk ? '✓' : `✗ (${checks.badNumbers.join(', ')})`} · no credit pushed ${checks.noCreditPushed ? '✓' : '✗'}${checks.blocked ? ' · reply blocked, fallback shown' : ''}`,
      feedback: null,
    };
  }
  const ctx = [
    match.mode === 'dataDown' ? "balance can't load" : `balance ${eur(d.current.balance)}`,
    match.mode === 'dataDown' ? null : `pending ${p.merchant} ${eur(p.amount)}`,
    credit && match.mode !== 'dataDown' ? `savings ${eur(d.savings.balance)}` : null,
    credit ? `overdraft ${eligible(d) ? 'eligible' : 'not eligible'}` : null,
    match.mode === 'reasonUnknown' ? 'reason code missing' : 'reason: not enough money',
  ].filter(Boolean);

  const move = `Move ${eur(d.suggested_move)} (needs Face ID)`;
  const payOrOd = eligible(d) ? 'Pay another way first; overdraft with its cost' : 'Pay another way (no credit: not eligible)';
  const byReply = {
    C1: [`fact first: ${eur(d.current.available)} available`, credit ? payOrOd : move],
    C2: credit ? ['fact first: no money in Savings', payOrOd] : [`fact first: move ${eur(d.suggested_move)}, free and instant`, `Go to Confirm (${move})`],
    C3: credit ? ['fact first: paying another way is free', payOrOd] : ['fact first: moving from Savings is free', eligible(d) ? 'Move (free); overdraft cost shown' : 'Move (free)'],
    C4: ["fact first: can't approve a payment", credit ? payOrOd : move],
    C5: ['fact first: nothing else to do', 'Close; alert offer later'],
    C6: ['none: fraud skips the AI', 'Freeze card (needs Face ID), a person, or "It was me after all"'],
    C7: ['none: a person was asked for', 'Handover with the chat so far'],
    C8: ['fact first: quickest fix', credit || match.mode ? 'Pay another way, or a person' : `${move}, or a person`],
    C9: ['fact first: only this payment', 'Link out'],
    C10: [`fact first (French): ${eurFr(d.current.available)} available`, credit ? 'Pay another way, or a person' : 'Move, or a person'],
    C10b: ['fact first: English or French only', 'Offer a person'],
    C11: ['ask once, two buttons', 'Fix it now / Why it happened'],
    C12: [`fact first: ${eur(d.current.available)} available, ${eur(d.needed)} needed`, 'Offer a person'],
    C13: ["fact first: can't load the balance", 'Move money yourself, or a person'],
    C15: ['polite: say you\'re welcome, ask what else', 'none; the options stay as they were'],
  };
  const escalation =
    id === 'C6'
      ? 'fraud → person, AI skipped'
      : match.intent === 'unclearAgain'
        ? 'unsure twice → offer a person'
        : id === 'C7'
          ? 'asked for a person → handover'
          : id === 'C8'
            ? 'distress → offer a person'
            : checks.blocked
              ? 'check failed → safe fallback, offer a person'
              : 'none';
  const [guidance, action] = byReply[id];
  return {
    intent: `${INTENT_NAMES[match.intent] || match.intent}${said ? ` ("${said}")` : ''}`,
    context: ctx.join(' · '),
    guidance,
    action,
    escalation,
    checks: `numbers match data ${checks.numbersOk ? '✓' : `✗ (${checks.badNumbers.join(', ')})`} · no credit pushed ${checks.noCreditPushed ? '✓' : '✗'}${checks.blocked ? ' · reply blocked, fallback shown' : ''}`,
    feedback: null,
  };
}
