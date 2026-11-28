// Final check (prompt 9): every line of text the browser suites saw on the
// phone (notes/audit/*.json, recorded with AUDIT=1) is checked
//   1. word for word against docs/02-conversation-script.md (or listed below
//      as screen chrome, with the reason), and
//   2. every number in it against data.js (or a fixed example figure from
//      copy.js EXAMPLES, or a figure derived from the data by a stated rule).
// Run: AUDIT=1 for each e2e suite, then: node scripts/audit-check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { baseData } = await import(root + '/src/data.js');
const { EXAMPLES } = await import(root + '/src/copy.js');
const norm = (t) => t.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const script = norm(fs.readFileSync(root + '/docs/02-conversation-script.md', 'utf8').replace(/[*>`_]/g, ''));

const dir = path.join(root, 'notes', 'audit');
const lines = new Set();
for (const f of ['happy-path', 'chat', 'panel', 'errors', 'backup', 'extras', 'chatmove'].map((s) => s + '.json')) {
  for (const l of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) lines.add(norm(l));
}

// Screen chrome: not said by the app or the assistant, so not in the script.
const CHROME = {
  '11:42': 'status bar clock and lock screen time (data: payment time)',
  Saturday: 'lock screen day (data: payment time "Sat")',
  Clarium: 'word mark (CLAUDE.md: word mark "Clarium" only)',
  C: 'app icon letter',
  'Face ID': 'Face ID card label (system UI)',
  '⌫': 'PIN pad delete key (labelled "Delete" for screen readers)',
  'Clarium Assistant (AI)': 'chat sheet title (script: the assistant\'s name)',
  '·': 'separator',
  'Type a message': 'chat box placeholder',
  Send: 'chat send button',
  'You:': 'screen-reader prefix',
};
const isPinKey = (l) => /^[0-9]$/.test(l);

// Allowed numbers.
const allowed = new Set();
const add = (n) => allowed.add(Math.round(Number(n) * 100));
const walk = (o) => {
  for (const v of Object.values(o)) {
    if (typeof v === 'number') add(v);
    else if (typeof v === 'string') (v.match(/\d+(?:\.\d+)?/g) || []).forEach(add);
    else if (v && typeof v === 'object') walk(v);
  }
};
walk(baseData);
walk(EXAMPLES);
['11', '42', '800', '000', '0800'].forEach(add); // time 11:42, phone 0800 000 000
for (let a = 5; a <= baseData.savings.balance; a += 5) {
  add(a); // stepper amounts (whole €5 steps up to Savings)
  add(baseData.current.available + a); // Available in Current after moving a
  add(baseData.savings.balance - a); // Savings after moving a
}
[25, 50, 100].forEach(add); // G limits (script)
add(baseData.suggested_move + 0.4); // overdraft: €25 + the data's example cost (€0.40)
for (let d = 0; d <= 9; d++) add(d); // PIN pad, counts
const numbersIn = (l) =>
  (l.replace(/0800 000 000/g, '0800').match(/\d+(?:[.,]\d+)?/g) || []).map((x) => x.replace(',', '.'));

// Ama's own words: what the tests and scenarios type into the chat (not app copy).
const typed = norm(
  ['scripts/e2e-chat.cjs', 'scripts/e2e-chatmove.cjs', 'scripts/e2e-panel.cjs', 'scripts/e2e-errors.cjs', 'scripts/e2e-happy-path.cjs', 'src/scenarios.js']
    .map((f) => fs.readFileSync(path.join(root, f), 'utf8'))
    .join('\n')
);
const theirWords = (l) => typed.includes(`'${l}'`) || typed.includes(`"${l}"`) || typed.includes(`'${l.toLowerCase()}'`);
// Event names (build spec 7b) on the handover card's "What was tried".
const { EVENTS } = await import(root + '/src/events.js');
const eventLine = (l) => l.split(', ').every((e) => EVENTS.includes(e.replace(/ \(.*\)$/, '')));
// Lines built only from data values and separators (G's list of moves).
// Scenario H's merchant ("Online casino", scenarios.js; in the script) counts as data too.
const dataWords = new Set([baseData.payment.merchant, baseData.payment.time, baseData.overdraft.rate_text, 'Online casino']);
const dataPart = (part) =>
  dataWords.has(part) || part.split(' ').every((t) => dataWords.has(t) || /^€\d+(\.\d\d)?$/.test(t) || ['Sat', '11:42'].includes(t));
const dataLine = (l) => dataWords.has(l) || l.split(' · ').every(dataPart);
// A line with the amount she chose (€25 in the script, €30 to €620 in €5 steps).
const withAmount = (l) => script.includes(l.replace(/€\d+(?!\.)/g, '€25'));

const why = {};
const ok = (l, reason) => {
  (why[reason] = why[reason] || []).push(l);
  return true;
};
const explained = (l) => {
  if (script.includes(l)) return true;
  const unq = l.replace(/^"(.*)"$/, '$1');
  if (unq !== l && (script.includes(unq) || theirWords(unq))) return ok(l, 'a quoted line on the handover card');
  if (l.startsWith('You: ') && theirWords(l.slice(5))) return ok(l, "Ama's words, quoted on the handover card");
  if (l.startsWith('Clarium Assistant (AI): ') && script.includes(l.slice(24))) return ok(l, 'the assistant, quoted on the handover card');
  if (l.includes(' → ') && l.split(' → ').every((n) => script.includes(n))) return ok(l, 'screen names on the handover card');
  if (eventLine(l)) return ok(l, 'event names on the handover card (build spec 7b)');
  if (dataLine(l)) return ok(l, 'built only from data values');
  if (theirWords(l)) return ok(l, 'Ama typing in the chat (test input)');
  if (withAmount(l)) return ok(l, 'the amount she chose in the stepper');
  if (l.includes(' · ') && l.split(' · ').every((x) => script.includes(x))) return ok(l, 'a list of labels from the script');
  const sa = l.match(/^Savings after this: €(\d+)\.00$/);
  if (sa && script.includes('Savings after this: €595.00') && (baseData.savings.balance - Number(sa[1])) % 5 === 0)
    return ok(l, 'Savings minus the amount she chose');
  return false;
};

const report = { notInScript: [], chrome: [], badNumbers: [] };
for (const l of [...lines].sort()) {
  if (CHROME[l] || isPinKey(l)) report.chrome.push(l);
  else if (!explained(l)) report.notInScript.push(l);
  const bad = numbersIn(l).filter((n) => !allowed.has(Math.round(Number(n) * 100)));
  if (bad.length) report.badNumbers.push(`${l}  ← ${bad.join(', ')}`);
}

console.log(`${lines.size} different lines seen on the phone across the seven browser suites`);
const nWhy = Object.values(why).flat().length;
console.log(`${lines.size - report.notInScript.length - report.chrome.length - nWhy} found word for word in the script`);
for (const [reason, ls] of Object.entries(why)) console.log(`${ls.length} ${reason}: ${ls.join(' | ')}`);
console.log(`${report.chrome.length} screen chrome (listed with reasons in this file)`);
console.log(`\nNOT IN THE SCRIPT (${report.notInScript.length}):`);
report.notInScript.forEach((l) => console.log('  ' + l));
console.log(`\nNUMBERS NOT FROM data.js (${report.badNumbers.length}):`);
report.badNumbers.forEach((l) => console.log('  ' + l));
if (report.notInScript.length || report.badNumbers.length) process.exitCode = 1;
