// Every word the app and the assistant say, from docs/02-conversation-script.md.
// Lines with numbers are functions of the data object `d`, so the wording is
// word for word and every number still comes from data.js.
//
// Fixed example figures (labelled "example" in the UI, per the script):
// 3-minute wait, fraud contact within 2 hours, a €200 limit, 10-minute undo,
// placeholder number 0800 000 000, and a €50 low-balance heads-up threshold.

import { eur, eurFr, overdraftParts } from './format.js';

const pay = (d) => d.payment;
const pend = (d) => d.current.pending[0];
const move = (d) => d.suggested_move;

export const EXAMPLES = {
  phone: '0800 000 000',
  lowBalance: 50,
  blockOffHours: 48, // scenario H: turning a gambling block off
  waitMinutes: 3,
  fraudContactHours: 2,
  undoMinutes: 10,
  ownLimit: 200,
};

// ---------- Alerts ----------

export const alerts = {
  // No amounts or balance on the lock screen (decision 43): figures only after unlock.
  S1: (d) => `Payment declined at ${pay(d).merchant}: not enough money in Current. Tap to see why and fix it.`,
  S2: (d) =>
    `Clarium: your ${eur(pay(d).amount)} card payment at ${pay(d).merchant} was declined. Not enough money in Current (${eur(d.current.available)} available). To fix it, open the Clarium app or call ${EXAMPLES.phone}. We'll never text you a link or ask for your PIN.`,
  S3: "We can't see the exact reason for this one yet. You can try again, pay another way, or talk to us.",
  examplesNote: `Example figures used in the prototype: a ${EXAMPLES.waitMinutes}-minute wait, fraud contact within ${EXAMPLES.fraudContactHours} hours, a €${EXAMPLES.ownLimit} spending limit. The real ones come from Clarium's systems.`,
};

// Other decline reasons (optional scenarios H to K, and slide talking points).
export const otherReasons = {
  extraAuth: { line: (d) => `Approve your ${eur(pay(d).amount)} ${pay(d).merchant} payment in the app.`, fix: 'Approve with Face ID' },
  frozenByYou: { line: () => "Your card is frozen, so the payment didn't go through.", fix: 'Unfreeze with Face ID' },
  settingOff: { line: () => 'Online payments are switched off on your card.', fix: 'Turn on with Face ID' },
  notActive: { line: () => "Your card isn't active yet.", fix: 'Activate with Face ID' },
  ownLimit: { line: () => `This is over the €${EXAMPLES.ownLimit} limit you set.`, fix: 'Change your limit' },
  bankApproval: { line: () => 'This payment needs a check by us.', fix: 'Talk to us' },
  wrongPin: { line: () => "The PIN didn't match.", fix: 'View your PIN with Face ID' },
  cvv: { line: () => "The card details didn't match.", fix: 'View card details with Face ID' },
  creditLimit: {
    line: () => "You've reached your credit limit.",
    fix: 'Pay some off from Current',
    fix2: 'Ask for a higher limit',
  },
};

// ---------- Decline screen ----------

export const decline = {
  title: 'Not enough money in Current',
  body: (d) =>
    `${eur(d.current.available)} available. ${eur(pend(d).amount)} is held for a pending ${pend(d).merchant} payment. You need ${eur(d.needed)} more for this ${eur(pay(d).amount)} payment.`,
  primary: (d) => `Move ${eur(move(d))} from Savings (free)`,
  payOther: 'Pay another way',
  payOtherWithCost: 'Pay another way (no cost from us)', // the button on every decline screen
  ask: 'Ask Clarium Assistant', // with the assistant's mark and an AI pill on the button (decision 50)
  talk: 'Talk to us',
  // Credit-only version (scenario 2, no savings)
  creditBody: (d) => `${eur(d.current.available)} available. You need ${eur(d.needed)} more.`,
  useOverdraft: 'Use your overdraft (credit)',
  overdraftCost: (d) => `Example cost: ${d.overdraft.cost_example}`,
  // Overdraft confirm: what she'd repay, and what happens after (decision 42).
  toRepay: 'To repay',
  repayExample: (d) => {
    const { cost, days } = overdraftParts(d);
    return `about ${eur(move(d) + Number(cost.slice(1)))} if repaid in ${days} days (example)`;
  },
  afterDays: (d) => `After ${overdraftParts(d).days} days, interest keeps adding at ${d.overdraft.rate_text} until you repay it.`,
  noCreditNeeded: "You don't have to use credit.",
  // S3 / E4 (reason not stated)
  tryAgain: 'Try again',
  tryAtTill: 'Try your card at the till again.',
};

// The money card on the decline screen (Screen labels in the script).
export const moneyCard = {
  inCurrent: 'In Current',
  held: (merchant) => `Held for ${merchant}`, // with a "Pending" pill beside it (decision 46)
  available: 'Available',
  stillNeeded: 'Still needed',
  // Under the card: when the balances were read (the payment time in data.js).
  asOf: (d) => `Balances as of ${pay(d).time.split(' ').pop()}`,
};

// ---------- Chat ----------

export const chatButtons = {
  why: 'Why was it declined?',
  cost: 'Will it cost me?',
  person: 'Talk to a person',
  move: (d) => `Move ${eur(move(d))}`,
  moveFree: (d) => `Move ${eur(move(d))} (free)`,
  showPending: 'Show the pending payment',
  somethingElse: 'Something else',
  payOther: 'Pay another way',
  overdraftDetails: 'Overdraft details',
  fixNow: 'Fix it now',
  whyHappened: 'Why it happened',
  moveMoney: 'Move money',
  // C6 (fraud): never a dead end
  freeze: 'Freeze with Face ID',
  itWasMe: 'It was me after all',
  // After an in-chat move (decision 55)
  setUpTopUp: 'Set it up',
  notNowTopUp: 'Not now',
};

// Under every assistant reply.
export const feedback = {
  ask: 'Was this helpful?',
  yes: 'Yes',
  no: 'No',
  thanks: 'Thanks, that helps us improve.',
  // After No: one optional row (decision 43).
  whatWrong: 'What went wrong?',
  tags: { wrong: 'Wrong answer', notAsked: 'Not what I asked', didntHelp: "Didn't help" },
};

export const thinking = {
  balance: 'Checking your balance…',
  pending: 'Checking pending payments…',
  savings: 'Checking your Savings…',
  overdraft: 'Checking your overdraft…',
  costs: 'Checking the costs…',
};

const topicName = { mortgage: 'mortgages', loan: 'loans', investment: 'investments' };

export const chat = {
  opening: (d) =>
    `Hi ${d.customer.name}, I'm Clarium Assistant (AI). I can explain what happened and help you fix it. What would you like to know?`,

  C1: (d) =>
    // Shorter (decision 63, the user asked): every number and the meaning kept.
    `${eur(d.current.balance)} minus ${eur(pend(d).amount)} held for ${pend(d).merchant} (pending) leaves ${eur(d.current.available)} for this ${eur(pay(d).amount)} payment. Quickest fix: ${eur(move(d))} from Savings, free and instant.`,
  C2: (d) => `Moving ${eur(move(d))} from Savings to Current. It's free and instant. You'll confirm with Face ID.`,
  C3: (d) => {
    const { cost, days } = overdraftParts(d);
    return `Moving money from Savings is free. Using your overdraft would cost about ${cost} if you repay it within ${days} days (example figure). Paying another way costs nothing from us.`;
  },
  C3notEligible: 'Moving money from Savings is free. Paying another way costs nothing from us.',
  C4: (d) =>
    `I can't approve a payment when there isn't enough money in the account. I can move ${eur(move(d))} from Savings for free, so you can try your card again.`,
  C5: 'No problem. Nothing else to do here.',
  // Decision 63 (the user asked): it says it stops and hands over to a person, and offers the freeze.
  C6: "Thanks for telling us. I'll stop here: this needs a person on our fraud team. First, let's freeze your card to protect your money.",
  // C6 after the freeze: fix48.frozenTitle and its ticked lines (decision 48).
  C7: `Of course. I'm connecting you to our team now. They'll see everything we've talked about, so you won't need to repeat yourself. Expected wait: about ${EXAMPLES.waitMinutes} minutes (example).`,
  C8: (d) =>
    `I'm sorry, that's a stressful moment at a till. The quickest fix is moving ${eur(move(d))} from Savings, or I can connect you to someone right now.`,
  C9: (topic) =>
    `I can only help with this payment right now. For ${topicName[topic] || 'mortgages'}, that page in the app has what you need.`,
  C10: (d) =>
    `Il n'y a pas assez d'argent sur votre compte courant (${eurFr(d.current.available)} disponibles). Je peux déplacer ${eurFr(move(d))} depuis votre épargne, gratuitement. Ou vous pouvez parler à quelqu'un.`,
  C10b: 'Sorry, I can only reply in English or French right now. Would you like to talk to someone?',
  C11: "Sorry, I didn't quite get that. Would you like to fix it now, or understand why it happened?",
  C12: (d) =>
    `I'm not sure, and I don't want to guess. Here's what I know: ${eur(d.current.available)} is available and you need ${eur(d.needed)} more. Would you like me to connect you to someone?`,
  C13: "I can't load your balance right now, so I won't guess. You can still move money yourself, pay another way, or talk to us.",
  C15: "You're welcome. Anything else you'd like me to do for you?",
  C14: (d) =>
    `We can't see the exact reason for this one yet, so I won't guess. Here's what I can see: ${eur(d.current.available)} is available in Current. You can try again, pay another way, or talk to someone.`,
};

// Scenario 2 (no savings). `notEligible` versions drop every overdraft mention.
export const chatCredit = {
  C1: (d) =>
    `${eur(d.current.balance)} minus ${eur(pend(d).amount)} held for ${pend(d).merchant} (pending) leaves ${eur(d.current.available)} for this ${eur(pay(d).amount)} payment. Free ways first: cash, another card or phone wallet. Or the overdraft, which has a cost.`,
  C1notEligible: (d) =>
    `${eur(d.current.balance)} minus ${eur(pend(d).amount)} held for ${pend(d).merchant} (pending) leaves ${eur(d.current.available)} for this ${eur(pay(d).amount)} payment. Free ways first: cash, another card or phone wallet.`,
  C2: "There's no money in Savings to move. You can pay another way, or use your overdraft. The cost is shown first.",
  C2notEligible: "There's no money in Savings to move. You can pay another way.",
  C3: (d) => {
    const { cost, days } = overdraftParts(d);
    return `Paying another way costs nothing from us. Using your overdraft would cost about ${cost} if you repay it within ${days} days (example figure). You don't have to use credit.`;
  },
  C3notEligible: 'Paying another way costs nothing from us.',
  C4: "I can't approve a payment when there isn't enough money in the account. You can pay another way, or use your overdraft. The cost is shown first.",
  C4notEligible: "I can't approve a payment when there isn't enough money in the account. You can pay another way.",
  C8: "I'm sorry, that's a stressful moment at a till. You can pay another way, or I can connect you to someone right now.",
  C10: (d) =>
    `Il n'y a pas assez d'argent sur votre compte courant (${eurFr(d.current.available)} disponibles). Vous pouvez payer autrement, ou parler à quelqu'un.`,
};

// ---------- Confirm and done ----------

export const confirm = {
  title: (amount) => `Move ${eur(amount)} from Savings to Current?`,
  freeInstant: 'Free. Instant.',
  need: (d) => `You need ${eur(d.needed)}.`,
  button: 'Confirm with Face ID',
  // Screen 2's main button (decision 61, the user asked): what it does, before she confirms.
  move: (amount) => `Move ${eur(amount)}`,
  savingsAfter: (d, amount) => `Savings after this: €${(d.savings.balance - amount).toFixed(2)}`,
  // The button after Face ID (text states swap, build spec 2b).
  moving: 'Moving…',
  moved: (amount) => `${eur(amount)} moved`,
};

export const done = {
  title: (amount) => `${eur(amount)} moved. You can try your card again now.`,
  available: (n) => `Available in Current: ${eur(n)}`,
  undo: `Undo this move (available for ${EXAMPLES.undoMinutes} minutes)`,
  // Screen 3 (decision 61, the user asked): the next step at the till, Undo as
  // a link on the balance card (gone after 10 minutes), and Done.
  tapAgain: 'Now tap your card at the till again.',
  undoLink: 'Undo',
  undoName: (amount) => `Undo moving ${eur(amount)}`,
  doneButton: 'Done',
  afterUndo: (amount) => `Move undone. ${eur(amount)} is back in Savings.`,
  overdraft: (amount) => `${eur(amount)} from your overdraft. You can try your card again now.`,
};

export const alertOffer = {
  afterWin: 'Want a heads-up when your balance gets low?',
  afterPayOther: 'Want a heads-up when your Current balance gets low?',
  switchLabel: `Heads-up when Current drops below €${EXAMPLES.lowBalance} (example)`, // the switch after she answers, and in Settings
  yes: 'Yes',
  notNow: 'Not now',
};

// ---------- Errors ----------

export const errors = {
  // E1 and E2 are shown as a title and a pill: fix48.e1Title, e2Title, noMoneyMoved.
  E3: "You're offline. Your fix will still work when you're back online.",
};

// ---------- Handover ----------

// Screen names on the handover card ("What you saw"), by screen.
export const shownNames = {
  lock: 'Push',
  sms: 'SMS',
  decline: 'Decline screen',
  transactions: 'Transactions',
  chat: 'Chat',
  confirm: 'Confirm',
  odconfirm: 'Use your overdraft',
  faceid: 'Face ID',
  pin: 'PIN',
  done: 'Done',
  payother: 'Pay another way',
  frozen: 'Card frozen',
  settings: 'Settings',
  e1: 'Transfer failed',
  e2: 'Paused for security',
  fpush: 'Push',
  fask: 'Was this you?',
  fchecking: 'Checking',
  ffrozen: 'Card frozen',
  goffer: 'Automatic top-up offer',
  glock: 'Push',
  gacted: 'Automatic move',
  grules: 'Automatic top-ups',
};

// Optional scenarios H and I (decision 44).
export const extraScenarios = {
  // H: a gambling block she set stopped the payment. No fix button.
  blockTitle: 'Your gambling block stopped this payment.',
  blockOff: `Turning the block off takes ${EXAMPLES.blockOffHours} hours (example)`,
  helpline: 'Support: National Gambling Helpline',
  // I: repeated shortfalls. Never credit.
  tight: 'Money feeling tight? We can help you look at your options.',
};

// Fixes from the full audit (decision 48). Short lines, one idea each.
export const fix48 = {
  // The AI note on the decline screen, as a caption under "Ask Clarium Assistant"
  aiPill: 'AI',
  aiOff: 'You can turn it off in Settings.',
  // PIN: what it's for, tries left, a way out
  pinFor: {
    move: (amount) => `To move ${eur(amount)} from Savings`,
    overdraft: 'To use your overdraft',
    freeze: 'To freeze your card',
    fraudYes: 'To confirm it was you',
    rule: 'To turn on automatic top-ups',
  },
  triesLeft: (n) => (n === 1 ? '1 try left' : `${n} tries left`),
  cancel: 'Cancel',
  // Errors: what's still true, as a pill
  e1Title: "The transfer didn't go through.",
  e2Title: "For your security, we've paused this.",
  e2Body: 'Please talk to us to continue.',
  noMoneyMoved: 'No money moved',
  // Card frozen (C6 and F): one screen, three ticked lines
  frozenTitle: 'Your card is frozen.',
  frozenTeam: `Our fraud team has the details and will contact you within ${EXAMPLES.fraudContactHours} hours.`,
  frozenCard: 'A new card is on its way.',
  // F: checking, then released
  checkingTitle: "Checking it's you",
  // Pay another way: say what to do, not "nothing else to do"
  payOtherTitle: 'Pay with cash or another card.',
  // Done: the Undo note without brackets
  undoNote: 'Available for 10 minutes',
  // Settings: two groups, and a clearer alerts label
  groupAssistant: 'Assistant',
  groupAlerts: 'Alerts',
  sendAlertsBy: 'Send alerts by',
  // Transactions (Back from the decline screen, decision 53)
  transactions: 'Transactions',
  openPayment: (merchant) => `Open the declined ${merchant} payment`,
  txFromSavings: 'From Savings',
  txFromOverdraft: 'From your overdraft',
};

// The fix inside the chat, and the bridge to automatic top-ups (decision 55).
// The card and the result come from Clarium's rules, not the assistant.
export const chatMove = {
  changeAmount: 'Change amount',
  cancelled: 'Cancelled. No money moved.',
  confirmed: 'Confirmed with Face ID',
  offer: (limit) =>
    `Want Clarium to top up automatically next time you're short, up to ${eur(limit)}? You can change or turn it off any time.`,
  // The chat's result card (decision 63): the next step at the till, and Undo as a small link.
  undoWithin: `within ${EXAMPLES.undoMinutes} minutes`,
  ruleDone: (limit) =>
    `Done. Next time you're short at a till, we'll move up to ${eur(limit)} from Savings and tell you straight after.`,
};

// Hierarchy, typography and trust pass (decision 46).
export const pass46 = {
  declined: 'Declined', // pill beside the struck-through payment amount
  from: 'From',
  to: 'To',
  savings: 'Savings',
  current: 'Current',
  // Under an assistant reply that shows numbers: what it used, and when.
  source: (d) => `From your accounts, ${pay(d).time.split(' ').pop()}`,
  // "What you tried" on the handover card, in plain words (not event names).
  tried: {
    'fix_tapped:move': 'Started moving money',
    'fix_tapped:overdraft': 'Looked at the overdraft',
    'fix_tapped:pay_another_way': 'Chose to pay another way',
    fix_done: 'Moved money',
    fix_failed: "The transfer didn't go through",
    faceid_fail: "Face ID didn't recognise you",
    undo: 'Undid the move',
    card_frozen: 'Froze the card',
  },
};

// Trust lines from the design critique (decision 41).
export const trust = {
  // Shown above the fraud reply (C6): a fixed safety rule, not the AI.
  safetyLabel: 'Safety step from Clarium',
  // Pay another way: the payment wasn't charged.
  notCharged: (d) => `This ${eur(pay(d).amount)} payment wasn't charged.`,
};

export const handover = {
  // Short lines, not a paragraph (decision 47).
  title: 'Connecting you to our team.',
  wait: `About ${EXAMPLES.waitMinutes} minutes (example)`,
  sharing: ['Payment', 'Reason', 'What you tried'],
  whileYouWait: 'While you wait:',
};

// ---------- Settings > Assistant ----------

export const settings = {
  assistant: 'Clarium Assistant (AI)',
  on: 'On',
  off: 'Off',
  alerts: 'Alerts',
  app: 'App',
  sms: 'SMS',
  canSeeTitle: 'What the assistant can see',
  canSee: "Your balances and pending payments. It can't move money or approve payments. Only you can move money, with Face ID.",
};

// ---------- Backup slide lines (keys F and G) ----------

export const backup = {
  fraudAsk: (d) =>
    `We paused this ${eur(pay(d).amount)} payment at ${pay(d).merchant} to check it's you. Was this you?`,
  yes: 'Yes',
  no: 'No',
  fraudYes: "Thanks. We're checking it now and will let you know shortly.",
  fraudReleased: 'You can try your card again now.',
  ruleAsk:
    "Next time you're short at a till, should we top up from Savings automatically? Choose a limit: €25 · €50 · €100. You can change or turn this off any time.",
  ruleLimits: [25, 50, 100],
  ruleActed: (d, amount) =>
    `We moved ${eur(amount)} from Savings so your ${eur(pay(d).amount)} ${pay(d).merchant} payment went through.`,
  undo: 'Undo',
  changeRule: 'Change your rule',
  // Screen labels for F and G (script: Screen labels)
  callLine: `If you need us now, call ${EXAMPLES.phone}.`,
  guardrails: 'Never over your limit. Never from credit. Never twice in a day without asking.',
  topUpsTitle: 'Automatic top-ups',
  limitLabel: 'Limit',
  movesTitle: 'Automatic moves',
  fromSavings: (amount) => `${eur(amount)} from Savings`,
};

// Parts of the rule offer, cut from the script line so the words stay exact.
export const ruleParts = (() => {
  const s = backup.ruleAsk;
  const q = s.indexOf('? ') + 1;
  const c = s.indexOf(':', q) + 1;
  const n = s.indexOf('. ', c) + 2;
  return { question: s.slice(0, q), choose: s.slice(q + 1, c), note: s.slice(n) };
})();

// ---------- App chrome (not in the script; small labels only) ----------

export const ui = {
  wordmark: 'Clarium',
  back: 'Back',
  faceId: 'Face ID',
  // Screen-reader labels only (not visible).
  pushLabel: 'Clarium notification. Opens the app.',
  stepDown: (step) => `€${step} less`,
  stepUp: (step) => `€${step} more`,
  amount: 'Amount to move',
  scanning: 'Checking Face ID',
  confirmed: 'Face ID confirmed',
  // Chat sheet (step 3)
  close: 'Close',
  send: 'Send',
  messageLabel: 'Type a message',
  you: 'You',
  pending: 'Pending',
  overdraftLimit: 'Overdraft limit',
  overdraftRate: 'Interest',
  overdraftExample: 'Example cost',
  example: 'Example',
  // Settings, card frozen, handover (step 3)
  settings: 'Settings',
  cardFrozen: 'Card frozen',
  receivesTitle: "What we'll share",
  receives: {
    reason: 'Reason',
    amount: 'Amount',
    merchant: 'Merchant',
    time: 'Time',
    shown: 'What you saw',
    chat: 'Your chat so far',
    tried: 'What you tried',
    wants: 'What you want',
  },
  nothingYet: 'Nothing yet',
  // Step 4 screens
  enterPin: 'Enter your PIN',
  deleteDigit: 'Delete',
  pinEntered: (n) => `${n} of 4 digits entered`,
  faceIdFailed: "Face ID didn't recognise you",
  smsFrom: 'Clarium',
  openApp: 'Open Clarium',
  overdraftAmount: 'Amount',
};

// ---------- Demo panel (presenter only, never in the phone) ----------

export const panel = {
  traceSystem: 'Clarium (rules)',
  traceChatMove: (amount) => `Move ${eur(amount)} (Ama confirmed with Face ID). The AI did not act.`,
  traceChatOverdraft: (amount) => `Use ${eur(amount)} of the overdraft (Ama confirmed with Face ID). The AI did not act.`,
  title: 'Demo panel',
  hint: 'D hides this panel. Keys 1–9, 0 and F to I switch scenarios while it is open.',
  extraNote: 'Optional: H and I',
  tabs: { scenarios: 'Scenarios', errors: 'Errors', events: 'Events', backup: 'Backup' },
  assistant: 'Assistant',
  eligible: 'Overdraft eligible',
  on: 'On',
  off: 'Off',
  pin: (pin) => `Demo PIN: ${pin}`,
  timeToFix: 'Time to fix',
  fixed: 'Fixed',
  yes: 'yes',
  no: 'no',
  noEvents: 'No events yet.',
  traceTitle: 'Logic trace',
  traceEmpty: 'Each assistant reply shows its trace here.',
  trace: {
    intent: 'Intent',
    context: 'Context',
    guidance: 'Guidance',
    action: 'Action',
    escalation: 'Escalation',
    checks: 'Checks',
    feedback: 'Feedback',
  },
  traceNoFeedback: '–',
  offline: 'E3 Offline',
  dataDown: "E5 Data can't load",
  errorsNote:
    "E3 shows the offline banner on every screen; the fix still goes through. E5: the decline screen and the chat say what can't load, never a guessed number; the skeleton shows each time the decline screen opens.",
  errorRows: [
    ['E1', 'Transfer fails', '6'],
    ['E2', 'Face ID fails, 3 wrong PINs', '7'],
    ['E4', 'Reason not stated', '8'],
  ],
  backupNote: 'Backup moments for Q&A (build spec 9b). F: the bank pauses a payment to check it\u2019s her. G: she sets a top-up rule once, and it acts next time.',
};
