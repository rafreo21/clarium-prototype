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
  title: C.decline.title, body: C.decline.body(d), primary: C.decline.primary(d), aiLine: C.decline.aiLine,
  creditBody: C.decline.creditBody(d), noCredit: C.decline.noCreditNeeded, tryAtTill: C.decline.tryAtTill,
  opening: C.chat.opening(d), C1: C.chat.C1(d), C2: C.chat.C2(d), C3: C.chat.C3(d), C3ne: C.chat.C3notEligible,
  C4: C.chat.C4(d), C5: C.chat.C5, C6: C.chat.C6, C6f: C.chat.C6frozen, C7: C.chat.C7, C8: C.chat.C8(d),
  C10: C.chat.C10(d), C10b: C.chat.C10b, C11: C.chat.C11, C12: C.chat.C12(d), C13: C.chat.C13,
  cC1: C.chatCredit.C1(d), cC1ne: C.chatCredit.C1notEligible(d), cC2: C.chatCredit.C2, cC2ne: C.chatCredit.C2notEligible,
  cC3: C.chatCredit.C3(d), cC3ne: C.chatCredit.C3notEligible, cC4: C.chatCredit.C4, cC4ne: C.chatCredit.C4notEligible,
  cC8: C.chatCredit.C8, cC10: C.chatCredit.C10(d),
  confirm: `${C.confirm.title(25)} ${C.confirm.freeInstant} ${C.confirm.need(d)}`,
  done: C.done.title(25), avail: C.done.available(availableAfter(d, 25)), undo: C.done.undo, afterUndo: C.done.afterUndo(25),
  odDone: C.done.overdraft(25), offer1: C.alertOffer.afterWin, offer2: C.alertOffer.afterPayOther,
  E1: C.errors.E1, E2: C.errors.E2, E3: C.errors.E3, handover: C.handover.text,
  canSee: C.settings.canSee, fraudAsk: C.backup.fraudAsk(d), fraudYes: C.backup.fraudYes, fraudNo: C.backup.fraudNo,
  ruleAsk: C.backup.ruleAsk, ruleActed: C.backup.ruleActed(d, 25),
  feedback: `${C.feedback.ask} ${C.feedback.yes} · ${C.feedback.no}`, feedbackThanks: C.feedback.thanks,
};
let bad = 0;
for (const [k, v] of Object.entries(lines)) if (!script.includes(v)) { bad++; process.exitCode = 1; console.log('NOT IN SCRIPT', k, '|', v); }
for (const t of ['mortgage','loan','investment']) console.log('C9', t, '|', C.chat.C9(t));
console.log(`${Object.keys(lines).length - bad}/${Object.keys(lines).length} lines found verbatim in the script`);
console.log('numbers:', checkNumbers(d).length ? checkNumbers(d) : 'add up', '| available after €25:', availableAfter(d, 25));
