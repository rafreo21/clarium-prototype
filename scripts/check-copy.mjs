// Checks every copy line (rendered with data.js) appears word for word in docs/02-conversation-script.md,
// and that the data object adds up. Run: npm run check:copy
import fs from 'node:fs';
import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const C = await import(root + '/src/copy.js');
const { freshData, checkNumbers, availableAfter } = await import(root + '/src/data.js');
const script = fs.readFileSync(root + '/docs/02-conversation-script.md', 'utf8');
const d = freshData();
const noElig = freshData(); noElig.overdraft.eligible = false;
const lines = {
  S1: C.alerts.S1(d), S2: C.alerts.S2(d), S3: C.alerts.S3,
  title: C.decline.title, body: C.decline.body(d), primary: C.decline.primary(d),
  creditBody: C.decline.creditBody(d), noCredit: C.decline.noCreditNeeded, tryAtTill: C.decline.tryAtTill,
  opening: C.chat.opening(d), C1: C.chat.C1(d), C2: C.chat.C2(d), C3: C.chat.C3(d),
  C4: C.chat.C4(d), C5: C.chat.C5, C6: C.chat.C6, C7: C.chat.C7, C8: C.chat.C8(d),
  C10: C.chat.C10(d), C10b: C.chat.C10b, C11: C.chat.C11, C12: C.chat.C12(d), C13: C.chat.C13,
  cC1: C.chatCredit.C1(d), cC2: C.chatCredit.C2,
  cC3: C.chatCredit.C3(d), cC4: C.chatCredit.C4,
  cC8: C.chatCredit.C8, cC10: C.chatCredit.C10(d),
  confirm: `${C.confirm.title(25)} ${C.confirm.freeInstant} ${C.confirm.need(d)}`,
  done: C.done.title(25), undo: C.done.undo, afterUndo: C.done.afterUndo(25),
  odDone: C.done.overdraft(25), offer1: C.alertOffer.afterWin, offer2: C.alertOffer.afterPayOther,
  E1: C.fix48.e1Title, E2: C.fix48.e2Title, E3: C.errors.E3, handover: C.handover.title,
  canSee: C.settings.canSee, fraudAsk: C.backup.fraudAsk(d), fraudYes: C.backup.fraudYes,
  ruleAsk: C.backup.ruleAsk, ruleActed: C.backup.ruleActed(d, 25),
  feedback: `${C.feedback.ask} ${C.feedback.yes} · ${C.feedback.no}`, feedbackThanks: C.feedback.thanks,
  c6buttons: `${C.chatButtons.freeze} · ${C.chatButtons.person} · ${C.chatButtons.itWasMe}`,
  C14: C.chat.C14(d), payOtherCost: C.decline.payOtherWithCost,
  enterPin: C.ui.enterPin, fraudCall: C.backup.callLine, guardrails: C.backup.guardrails,
  topUps: `${C.backup.topUpsTitle} · ${C.backup.limitLabel} · ${C.backup.movesTitle}`,
  ruleQ: C.ruleParts.question, ruleChoose: C.ruleParts.choose, ruleNote: C.ruleParts.note,
  fraudReleased: C.backup.fraudReleased,
  confirmSwap: `${C.confirm.moving} then ${C.confirm.moved(25)}`,
  moneyCard: `${C.moneyCard.inCurrent} · ${C.moneyCard.held(d.current.pending[0].merchant)} (with a Pending pill) · ${C.moneyCard.available} · ${C.moneyCard.stillNeeded}`, overdraftAmount: `**Overdraft confirm (scenario 2):** ${C.ui.overdraftAmount}`,
};
// Every other string in copy.js (labels, buttons, screen-reader text) must be
// in the script too. Lines checked above as derived or as a template are
// rendered with their real arguments; the presenter's panel and the optional
// other reasons (not on Ama's screens) are left out.
const TEMPLATES = {
  'chat.C9': () => C.chat.C9('mortgage').replace('mortgages', '[mortgages / loans / investments]'), // the script's template
  'done.available': () => C.done.available(availableAfter(d, 25)),
  'moneyCard.held': () => C.moneyCard.held(d.current.pending[0].merchant),
  'ui.stepDown': () => C.ui.stepDown(5),
  'ui.stepUp': () => C.ui.stepUp(5),
  'ui.pinEntered': () => C.ui.pinEntered(2),
  'backup.fromSavings': () => C.backup.fromSavings(25),
  'backup.ruleActed': () => C.backup.ruleActed(d, 25),
  'confirm.savingsAfter': () => C.confirm.savingsAfter(d, 25),
  'fix48.triesLeft': () => `${C.fix48.triesLeft(2)} · ${C.fix48.triesLeft(1)}`,
  'fix48.pinFor.move': () => C.fix48.pinFor.move(25),
  'fix48.openPayment': () => C.fix48.openPayment(d.payment.merchant),
  'chatMove.offer': () => C.chatMove.offer(50),
  'chatMove.ruleDone': () => C.chatMove.ruleDone(50),
  'done.undoName': () => C.done.undoName(25),
};
const DERIVED = ['chat.C3notEligible', 'chatCredit.C1notEligible', 'chatCredit.C2notEligible', 'chatCredit.C3notEligible', 'chatCredit.C4notEligible', 'done.available'];
const labelMiss = [];
let labelCount = 0;
const walkCopy = (o, pre) => {
  for (const [k, v] of Object.entries(o)) {
    const n = `${pre}.${k}`;
    if (DERIVED.includes(n)) continue;
    let text = null;
    if (TEMPLATES[n]) text = TEMPLATES[n]();
    else if (typeof v === 'string') text = v;
    else if (typeof v === 'function') {
      let r;
      try { r = v(d); } catch { r = null; }
      text = typeof r === 'string' && !/undefined|NaN|\[object/.test(r) ? r : v(25);
    } else if (v && typeof v === 'object' && !Array.isArray(v)) walkCopy(v, n);
    if (text == null) continue;
    labelCount++;
    if (!script.replace(/\*\*/g, '').includes(text)) labelMiss.push(`${n} | ${text}`);
  }
};
for (const k of Object.keys(C)) if (!['panel', 'EXAMPLES', 'otherReasons'].includes(k) && typeof C[k] === 'object') walkCopy(C[k], k);
labelMiss.forEach((m) => { process.exitCode = 1; console.log('COPY.JS STRING NOT IN SCRIPT', m); });
console.log(`${labelCount - labelMiss.length}/${labelCount} strings in copy.js found in the script`);

// Lines the docs give as a rule rather than word for word. Each must be built
// only from sentences that appear in the script (no new wording).
const spec = fs.readFileSync(root + '/docs/01-build-spec.md', 'utf8');
const derived = {
  C3ne: [C.chat.C3notEligible, 'C3 with the overdraft sentence dropped (script: only appears if eligible)'],
  cC1ne: [C.chatCredit.C1notEligible(d), 'scenario 2 C1, overdraft mention dropped (script rule)'],
  cC2ne: [C.chatCredit.C2notEligible, 'scenario 2 C2, overdraft mention dropped (script rule)'],
  cC3ne: [C.chatCredit.C3notEligible, 'scenario 2 C3, overdraft mention dropped (script rule)'],
  cC4ne: [C.chatCredit.C4notEligible, 'scenario 2 C4, overdraft mention dropped (script rule)'],
  avail: [C.done.available(availableAfter(d, 25)), 'build spec 2b: "Available in Current" shown on Done'],
};
const sentences = (t) => t.match(/[^.?!]+[.?!]+(\)?)?/g).map((x) => x.trim());
let badDerived = 0;
for (const [k, [v, why]] of Object.entries(derived)) {
  const src = k === 'avail' ? spec : script;
  const parts = k === 'avail' ? ['Available in Current'] : sentences(v);
  // A sentence may end early where the overdraft clause was cut ("You can pay another way[, or use your overdraft…]").
  const missing = parts.filter((x) => !src.includes(x) && !src.includes(x.replace(/[.?!]$/, ',')));
  if (missing.length) { badDerived++; process.exitCode = 1; console.log('DERIVED LINE HAS NEW WORDING', k, '|', missing.join(' / ')); }
}
console.log(`${Object.keys(derived).length - badDerived}/${Object.keys(derived).length} derived lines built only from doc wording`);

let bad = 0;
for (const [k, v] of Object.entries(lines)) if (!script.includes(v)) { bad++; process.exitCode = 1; console.log('NOT IN SCRIPT', k, '|', v); }
for (const t of ['mortgage','loan','investment']) console.log('C9', t, '|', C.chat.C9(t));
console.log(`${Object.keys(lines).length - bad}/${Object.keys(lines).length} lines found verbatim in the script`);
console.log('numbers:', checkNumbers(d).length ? checkNumbers(d) : 'add up', '| available after €25:', availableAfter(d, 25));
