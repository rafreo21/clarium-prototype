// Tests the Events tab's log (src/events.js) with a fake clock.
// Run: npm run test:events
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { createEventLog, EVENTS, FIX_TYPES } = await import(root + '/src/events.js');

let ms = 1_000_000;
const tick = (s) => (ms += s * 1000);
const log = createEventLog(() => ms);
const names = () => log.entries().map((e) => e.name);
let passed = 0;
const test = (label, fn) => { fn(); passed++; console.log('ok  ', label); };

test('before anything: Time to fix "–", Fixed no', () => {
  assert.deepEqual(log.summary(), { timeToFix: '–', fixed: 'no' });
});

test('happy path logs every step with seconds since the decline', () => {
  log.log('decline_shown');
  tick(4); log.log('push_opened');
  tick(3); log.log('fix_tapped', 'move');
  tick(2); log.log('faceid_ok');
  tick(1); log.log('fix_done');
  tick(1); log.log('retry_success', 'simulated');
  assert.deepEqual(names(), ['decline_shown', 'push_opened', 'fix_tapped', 'faceid_ok', 'fix_done', 'retry_success', 'time_to_fix']);
  assert.deepEqual(log.entries().map((e) => e.t), [0, 4, 7, 9, 10, 11, 11]);
  assert.equal(log.entries()[2].detail, 'move');
  assert.equal(log.entries()[6].detail, '11s');
});

test('top of the tab: Time to fix 11s (when Done showed), Fixed yes', () => {
  assert.deepEqual(log.summary(), { timeToFix: '11s', fixed: 'yes' });
});

test('undo sets Fixed back to no', () => {
  tick(5); log.log('undo');
  assert.deepEqual(log.summary(), { timeToFix: '–', fixed: 'no' });
});

test('Reset clears the log and the clock', () => {
  log.clear();
  assert.equal(log.entries().length, 0);
  assert.deepEqual(log.summary(), { timeToFix: '–', fixed: 'no' });
  tick(100); log.log('decline_shown');
  assert.equal(log.entries()[0].t, 0);
});

test('failure path: faceid_fail (pin) and fix_failed leave Fixed no', () => {
  tick(2); log.log('fix_tapped', 'move');
  log.log('faceid_fail', 'face');
  log.log('faceid_fail', 'pin');
  log.log('fix_failed');
  assert.deepEqual(log.summary(), { timeToFix: '–', fixed: 'no' });
});

test('chat events carry their detail', () => {
  log.log('chat_opened');
  log.log('intent', 'why');
  log.log('helpful_yes');
  log.log('overdraft_viewed');
  log.log('handover_started', 'talk_to_us');
  const last = log.entries().slice(-5);
  assert.deepEqual(last.map((e) => [e.name, e.detail]), [
    ['chat_opened', null], ['intent', 'why'], ['helpful_yes', null], ['overdraft_viewed', null], ['handover_started', 'talk_to_us'],
  ]);
});

test('every event in the spec list is accepted; unknown names are refused', () => {
  const required = ['decline_shown', 'push_opened', 'fix_tapped', 'faceid_ok', 'faceid_fail', 'fix_done', 'fix_failed',
    'retry_success', 'time_to_fix', 'chat_opened', 'intent', 'helpful_yes', 'helpful_no', 'handover_started',
    'overdraft_viewed', 'overdraft_used', 'card_frozen', 'undo', 'error_shown',
    'auto_topup_offered', 'auto_topup_accepted', 'auto_topup_declined'];
  assert.deepEqual([...EVENTS].sort(), [...required].sort());
  assert.throws(() => log.log('approved_payment'));
});

test('fix_tapped takes the 7b types only', () => {
  assert.deepEqual(FIX_TYPES, ['move', 'unfreeze', 'activate', 'overdraft', 'pay_another_way']);
  for (const t of FIX_TYPES) log.log('fix_tapped', t);
  assert.throws(() => log.log('fix_tapped', 'approve'));
});

test('overdraft path: fix_tapped overdraft, overdraft_used, Done gives time to fix', () => {
  log.clear(); log.log('decline_shown');
  tick(6); log.log('overdraft_viewed');
  tick(2); log.log('fix_tapped', 'overdraft');
  tick(2); log.log('faceid_ok'); log.log('fix_done'); log.log('overdraft_used');
  tick(1); log.log('retry_success', 'simulated');
  assert.deepEqual(log.summary(), { timeToFix: '11s', fixed: 'yes' });
});

test('subscribers hear every change (the tab updates live)', () => {
  let calls = 0;
  const off = log.subscribe(() => calls++);
  log.log('card_frozen');
  log.clear();
  off();
  log.log('decline_shown');
  assert.equal(calls, 2);
});

console.log(`${passed} event tests passed`);
