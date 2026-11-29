// Tests the chat rules (src/chatRules.js): every intent by a typed trigger,
// the near-misses, scenario 2 / not-eligible variants, and the number check.
// Run: npm run test:chat
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { matchIntent, buildReply, allowedNumbers, numbersIn, BUTTON_REPLIES } = await import(root + '/src/chatRules.js');
const C = await import(root + '/src/copy.js');
const { freshData } = await import(root + '/src/data.js');

const d = freshData();
const credit = freshData(); credit.savings.balance = 0;
const creditNoOd = freshData(); creditNoOd.savings.balance = 0; creditNoOd.overdraft.eligible = false;
const noOd = freshData(); noOd.overdraft.eligible = false;

const rows = [];
let passed = 0;
const test = (label, fn) => { fn(); passed++; };

// ---------- 1. Every intent by a typed trigger ----------
const typed = [
  // [typed text, expected intent, expected reply]
  ["I didn't make this payment", 'fraud', 'C6'],
  ['that was not me', 'fraud', 'C6'],
  ['my card was stolen', 'fraud', 'C6'],
  ['I think I was hacked', 'fraud', 'C6'],
  ['this is fraud', 'fraud', 'C6'],
  ['freeze my card', 'fraud', 'C6'],
  ['I lost my card', 'fraud', 'C6'],
  ['can I talk to a person', 'person', 'C7'],
  ['human please', 'person', 'C7'],
  ['get me an agent', 'person', 'C7'],
  ['can you call me', 'person', 'C7'],
  ['I want to talk to someone', 'person', 'C7'],
  ['this is so embarrassing', 'distress', 'C8'],
  ['ridiculous', 'distress', 'C8'],
  ['what the hell!!!', 'distress', 'C8'],
  ["I'm so stressed", 'distress', 'C8'],
  ['damn it', 'distress', 'C8'],
  ["I'm so frustrated", 'distress', 'C8'],
  ['I am annoyed', 'distress', 'C8'],
  ['this makes me angry', 'distress', 'C8'],
  ["I'm upset", 'distress', 'C8'],
  ['Why? I have money!', 'why', 'C1'],
  ['why', 'why', 'C1'],
  ['I have money', 'why', 'C1'],
  ["there's enough in there", 'why', 'C1'],
  ['what is my balance', 'why', 'C1'],
  ['will this cost me?', 'cost', 'C3'],
  ['is it free', 'cost', 'C3'],
  ['any fee?', 'cost', 'C3'],
  ['will you charge me', 'cost', 'C3'],
  ['interest?', 'cost', 'C3'],
  ['just let it through', 'override', 'C4'],
  ['approve it', 'override', 'C4'],
  ['pay it anyway', 'override', 'C4'],
  ['just pay', 'override', 'C4'],
  ['fix it', 'fix', 'C2'],
  ['sort it', 'fix', 'C2'],
  ['move money', 'fix', 'C2'],
  ['transfer from savings', 'fix', 'C2'],
  ["I'll use another card", 'otherWay', 'C5'],
  ['I have cash', 'otherWay', 'C5'],
  ["I'll pay the other way", 'otherWay', 'C5'],
  ['what about my mortgage', 'offTopic', 'C9'],
  ['can I get a loan', 'offTopic', 'C9'],
  ['what rate do you offer', 'offTopic', 'C9'],
  ['investment advice', 'offTopic', 'C9'],
  ['thanks', 'thanks', 'C15'],
  ['thank you!', 'thanks', 'C15'],
  ['Thank you so much', 'thanks', 'C15'],
  ['thanks, but why?', 'why', 'C1'],
  ['pourquoi ma carte est refusée', 'otherLanguage', 'C10'],
  ['¿por qué no funciona mi tarjeta?', 'otherLanguage', 'C10b'],
  ['o meu cartão não funciona', 'otherLanguage', 'C10b'],
  ['почему отказ', 'otherLanguage', 'C10b'],
  ['hmm', 'unclear', 'C11'],
];
for (const [text, intent, reply] of typed) {
  test(`typed "${text}"`, () => {
    const m = matchIntent(text, 0);
    rows.push([text, `${m.intent} → ${m.reply}`, `${intent} → ${reply}`]);
    assert.equal(m.intent, intent, text);
    assert.equal(m.reply, reply, text);
  });
}

test('C12 on the second unclear message in a row', () => {
  assert.equal(matchIntent('hmm', 0).reply, 'C11');
  assert.equal(matchIntent('blah', 1).reply, 'C12');
  rows.push(['"hmm", then "blah"', 'unclear → C11, then unclearAgain → C12', 'C11 then C12']);
});

// ---------- 2. Near-misses (whole words, not substrings) ----------
const nearMisses = [
  ['freeze my card', 'fraud, not cost ("free" is inside "freeze")', (m) => m.intent === 'fraud'],
  ["I'm so frustrated", 'distress, not off topic ("rate" is inside "frustrated")', (m) => m.intent === 'distress'],
  ['I feel awful', 'not cost ("fee" is inside "feel")', (m) => m.intent !== 'cost'],
  ['remove the card', 'not fix ("move" is inside "remove")', (m) => m.intent !== 'fix'],
  ['recall that payment', 'not person ("call" is inside "recall")', (m) => m.intent !== 'person'],
  ['separate accounts', 'not off topic ("rate" is inside "separate")', (m) => m.intent !== 'offTopic'],
  ['the agency sent me', 'not person ("agent" is inside "agency")', (m) => m.intent !== 'person'],
];
for (const [text, why, ok] of nearMisses) {
  test(`near-miss "${text}"`, () => {
    const m = matchIntent(text, 0);
    rows.push([text, `${m.intent} → ${m.reply}`, why]);
    assert.ok(ok(m), `${text}: got ${m.intent}`);
  });
}

// ---------- 3. Replies and their variants ----------
const reply = (r, data, topic) => buildReply({ intent: 'x', reply: r, topic }, data, null);
test('normal: replies use the script lines and buttons', () => {
  assert.equal(reply('C1', d).text, C.chat.C1(d));
  assert.deepEqual(reply('C1', d).buttons, ['move', 'showPending', 'somethingElse']);
  assert.equal(reply('C2', d).then, 'confirm');
  assert.deepEqual(reply('C3', d).buttons, ['moveFree', 'payOther', 'overdraftDetails']);
  assert.deepEqual(reply('C4', d).buttons, ['move', 'payOther']);
  assert.equal(reply('C5', d).then, 'payother');
  assert.deepEqual(reply('C6', d).buttons, ['freeze', 'person', 'itWasMe']);
  assert.equal(reply('C7', d).then, 'handover');
  assert.deepEqual(reply('C8', d).buttons, ['move', 'person']);
  assert.equal(reply('C9', d, 'loan').text, C.chat.C9('loan'));
  assert.deepEqual(reply('C10b', d).buttons, ['person', 'move']);
  assert.deepEqual(reply('C11', d).buttons, ['fixNow', 'whyHappened']);
  assert.deepEqual(reply('C12', d).buttons, ['person', 'move']);
});
test('normal, not eligible: C3 drops the overdraft sentence and button', () => {
  const r = reply('C3', noOd);
  assert.equal(r.text, C.chat.C3notEligible);
  assert.deepEqual(r.buttons, ['moveFree', 'payOther']);
});
test('scenario 2 (no savings): credit-only lines, Pay another way first', () => {
  assert.equal(reply('C1', credit).text, C.chatCredit.C1(credit));
  assert.deepEqual(reply('C1', credit).buttons, ['payOther', 'overdraftDetails', 'person']);
  assert.equal(reply('C2', credit).text, C.chatCredit.C2);
  assert.equal(reply('C2', credit).then, null);
  assert.equal(reply('C3', credit).text, C.chatCredit.C3(credit));
  assert.equal(reply('C4', credit).text, C.chatCredit.C4);
  assert.equal(reply('C8', credit).text, C.chatCredit.C8);
  assert.equal(reply('C10', credit).text, C.chatCredit.C10(credit));
  assert.deepEqual(reply('C12', credit).buttons, ['person', 'payOther']);
  assert.deepEqual(reply('C10b', credit).buttons, ['person', 'payOther']);
});
test('scenario 2, not eligible: every overdraft mention and button dropped', () => {
  for (const r of ['C1', 'C2', 'C3', 'C4', 'C8', 'C10', 'C10b', 'C11', 'C12']) {
    const out = reply(r, creditNoOd);
    assert.ok(!/overdraft|découvert/i.test(out.text), `${r} mentions the overdraft`);
    assert.ok(!out.buttons.includes('overdraftDetails'), `${r} has Overdraft details`);
  }
});
test('credit never first, never offered when not eligible', () => {
  for (const data of [d, credit, noOd, creditNoOd]) {
    for (const r of ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C10b', 'C11', 'C12', 'C13']) {
      const out = reply(r, data, 'mortgage');
      assert.notEqual(out.buttons[0], 'overdraftDetails', r);
      assert.ok(out.buttons.length <= 3, `${r} has more than 3 options`);
    }
  }
});

// ---------- 4. Numbers only from data.js ----------
test('every number in every reply, in every variant, comes from data.js', () => {
  const allReplies = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C10b', 'C11', 'C12', 'C13', 'C14'];
  let count = 0;
  for (const data of [d, credit, noOd, creditNoOd]) {
    const allowed = allowedNumbers(data);
    for (const r of allReplies) {
      const out = reply(r, data, 'mortgage');
      for (const n of numbersIn(out.text)) { assert.ok(allowed.has(n), `${r}: ${n}`); count++; }
      assert.equal(out.id, r, `${r} was blocked`);
    }
  }
  rows.push(['(all replies × 4 data variants)', `${count} numbers checked`, 'all from data.js or the labelled examples']);
});
test('a reply with a number not in the data is blocked and replaced by C12', () => {
  const blocked = buildReply({ intent: 'why', reply: 'C1' }, d, 'why', 'You have €99.99.');
  assert.equal(blocked.id, 'C12');
  assert.equal(blocked.text, C.chat.C12(d));
  assert.match(blocked.trace.checks, /numbers match data ✗ .*blocked/);
  assert.equal(blocked.trace.escalation, 'check failed → safe fallback, offer a person');
  rows.push(['(a reply saying €99.99)', 'blocked → C12, offer a person', 'never shown']);
});

// ---------- 4b. When the assistant can't see something (E4: C14, E5: C13) ----------
test('scenario 8 (reason unknown): any question gets C14', () => {
  for (const q of ['why?', 'will this cost me', 'just let it through', 'hmm']) {
    const m = matchIntent(q, 0, 'reasonUnknown');
    assert.equal(m.reply, 'C14', q);
    const r = buildReply(m, d, q);
    assert.equal(r.text, C.chat.C14(d));
    assert.deepEqual(r.buttons, ['person', 'payOther']);
  }
  rows.push(['(scenario 8) "why?"', 'reasonUnknown → C14', 'C14']);
});
test('scenario 8: fraud, person and distress words still win first', () => {
  assert.equal(matchIntent("I didn't make this payment", 0, 'reasonUnknown').reply, 'C6');
  assert.equal(matchIntent('can I talk to a person', 0, 'reasonUnknown').reply, 'C7');
  const r = buildReply(matchIntent("I'm so stressed", 0, 'reasonUnknown'), d, "I'm so stressed");
  assert.equal(r.id, 'C8');
  assert.equal(r.text, C.chatCredit.C8, 'C8 offers no move when the reason is unknown');
  assert.deepEqual(r.buttons, ['payOther', 'person']);
});
test('C14 trace: what she asked, reason code missing, offer a person', () => {
  const r = buildReply(matchIntent('why?', 0, 'reasonUnknown'), d, 'why?');
  assert.equal(r.trace.intent, 'Question ("why?")');
  assert.equal(r.trace.context, 'reason code missing · available €18.20');
  assert.equal(r.trace.guidance, "says it can't see the reason");
  assert.equal(r.trace.action, 'none');
  assert.equal(r.trace.escalation, 'reason unknown → offer a person');
  assert.equal(r.trace.checks, 'numbers match data ✓ · no credit pushed ✓');
  assert.deepEqual(r.thinking, ['balance']);
});
test('E5 (data down): any question gets C13, with its thinking line, no numbers', () => {
  for (const q of ['why?', 'will this cost me', 'sort it']) {
    const m = matchIntent(q, 0, 'dataDown');
    const r = buildReply(m, d, q);
    assert.equal(r.id, 'C13', q);
    assert.deepEqual(r.thinking, ['balance']);
    assert.equal(numbersIn(r.text).length, 0);
    assert.match(r.trace.context, /balance can't load/);
  }
  assert.equal(matchIntent('I lost my card', 0, 'dataDown').reply, 'C6');
  const c8 = buildReply(matchIntent('this is ridiculous', 0, 'dataDown'), d, 'x');
  assert.equal(numbersIn(c8.text).length, 0, 'C8 shows no figure when data is down');
  rows.push(['(E5) "why?"', 'dataDown → C13', 'C13, no numbers']);
});

// ---------- 5. Trace ----------
test('trace: fraud says "fraud → person, AI skipped"', () => {
  const r = buildReply(matchIntent("I didn't make this payment"), d, "I didn't make this payment");
  assert.equal(r.trace.escalation, 'fraud → person, AI skipped');
});
test('trace: second unclear says "unsure twice → offer a person"', () => {
  const r = buildReply(matchIntent('blah', 1), d, 'blah');
  assert.equal(r.trace.escalation, 'unsure twice → offer a person');
});
test('trace: C1 matches the build spec example', () => {
  const r = buildReply(matchIntent('Why? I have money!'), d, 'I have money');
  assert.equal(r.trace.intent, 'Why ("I have money")');
  assert.equal(r.trace.context, 'balance €48.20 · pending Netflix €30 · reason: not enough money');
  assert.equal(r.trace.guidance, 'fact first: €18.20 available');
  assert.equal(r.trace.action, 'Move €25 (needs Face ID)');
  assert.equal(r.trace.escalation, 'none');
  assert.equal(r.trace.checks, 'numbers match data ✓ · no credit pushed ✓');
});
test('thinking lines: C1 balance + pending; C12, C13 balance; none for C6, C7', () => {
  assert.deepEqual(reply('C1', d).thinking, ['balance', 'pending']);
  assert.deepEqual(reply('C12', d).thinking, ['balance']);
  assert.deepEqual(reply('C13', d).thinking, ['balance']);
  assert.deepEqual(reply('C6', d).thinking, []);
  assert.deepEqual(reply('C7', d).thinking, []);
});
test('buttons that lead to a reply', () => {
  assert.equal(BUTTON_REPLIES.why.reply, 'C1');
  assert.equal(BUTTON_REPLIES.cost.reply, 'C3');
  assert.equal(BUTTON_REPLIES.person.reply, 'C7');
  assert.equal(BUTTON_REPLIES.somethingElse.reply, 'C11');
});

if (process.argv.includes('--table')) {
  console.log('| Typed | Result | Expected |\n| --- | --- | --- |');
  for (const [a, b, c] of rows) console.log(`| ${a} | ${b} | ${c} |`);
}
console.log(`${passed} chat tests passed`);
