// The event log behind the demo panel's Events tab (build spec section 7b).
// Shows how the main metric (declined purchases that succeed within
// 10 minutes) and the week-one signal (push opened within 60 seconds,
// fix completed) would be measured. Nothing leaves the page.

export const EVENTS = [
  'decline_shown',
  'push_opened',
  'fix_tapped',
  'faceid_ok',
  'faceid_fail',
  'fix_done',
  'fix_failed',
  'retry_success',
  'time_to_fix',
  'chat_opened',
  'intent',
  'helpful_yes',
  'helpful_no',
  'handover_started',
  'overdraft_viewed',
  'overdraft_used',
  'card_frozen',
  'undo',
  'error_shown',
  'auto_topup_offered',
  'auto_topup_accepted',
  'auto_topup_declined',
];

// fix_tapped types (build spec 7b: move, unfreeze, activate, overdraft, pay another way).
export const FIX_TYPES = ['move', 'unfreeze', 'activate', 'overdraft', 'pay_another_way'];

// `now` returns milliseconds; injectable so tests can control the clock.
export function createEventLog(now = () => Date.now()) {
  let entries = [];
  let start = null; // time of decline_shown
  let fixedAt = null; // seconds since decline when the Done screen showed
  let fixed = false;
  const listeners = new Set();

  const secondsSinceDecline = () => (start === null ? 0 : Math.round((now() - start) / 1000));
  const notify = () => listeners.forEach((fn) => fn());

  function log(name, detail) {
    if (!EVENTS.includes(name)) throw new Error(`Unknown event: ${name}`);
    // A fix tapped in the chat carries its source: "move (chat)" (decision 55).
    if (name === 'fix_tapped' && !FIX_TYPES.includes(String(detail).replace(/ \(chat\)$/, ''))) throw new Error(`Unknown fix type: ${detail}`);
    if (name === 'decline_shown') start = now();
    const t = secondsSinceDecline();
    entries = [...entries, { name, detail: detail ?? null, t }];

    if (name === 'fix_done') fixed = true;
    // The Done screen logs retry_success (simulated); time_to_fix goes with it.
    if (name === 'retry_success') {
      fixedAt = t;
      entries = [...entries, { name: 'time_to_fix', detail: `${t}s`, t }];
    }
    if (name === 'undo') {
      fixed = false;
      fixedAt = null;
    }
    notify();
  }

  // Add a detail to the latest event of this name (the reason after "No").
  function amend(name, detail) {
    for (let i = entries.length - 1; i >= 0; i--) {
      if (entries[i].name === name) {
        entries = entries.map((e, j) => (j === i ? { ...e, detail } : e));
        notify();
        return;
      }
    }
  }

  function clear() {
    entries = [];
    start = null;
    fixedAt = null;
    fixed = false;
    notify();
  }

  // What the top of the Events tab shows.
  function summary() {
    return {
      timeToFix: fixed && fixedAt !== null ? `${fixedAt}s` : '–',
      fixed: fixed ? 'yes' : 'no',
    };
  }

  return {
    log,
    amend,
    clear,
    summary,
    entries: () => entries,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
