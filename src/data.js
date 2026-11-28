// The one data object (build spec section 3). Every number the app or the
// assistant shows comes from here. Scenarios copy and adjust it; they never
// change this original.

export const baseData = {
  customer: { name: 'Ama', language: 'en' },
  payment: { merchant: 'Lidl', amount: 42.6, time: 'Sat 11:42', channel: 'in-store', kind: 'groceries' },
  current: { balance: 48.2, pending: [{ merchant: 'Netflix', amount: 30.0, kind: 'entertainment' }], available: 18.2 },
  savings: { balance: 620.0 },
  overdraft: {
    eligible: true,
    limit: 500,
    rate_text: '19.9% a year',
    cost_example: 'about €0.40 if repaid in 30 days',
  },
  needed: 24.4,
  suggested_move: 25.0,
  settings: { assistant_on: true, alerts: 'push' },
  // Earlier payments that went through, for the Transactions list only (the
  // user asked for two, decision 53). Example figures: used in no calculation,
  // already taken out of the balance above.
  recent: [
    { merchant: 'Bus fare', amount: 2.4, time: 'Fri 18:05', kind: 'transport' },
    { merchant: 'Pharmacy', amount: 8.9, time: 'Fri 09:14', kind: 'health' },
  ],
};

// A fresh, deep copy so a scenario can change it safely.
export function freshData() {
  return structuredClone(baseData);
}

const cents = (n) => Math.round(n * 100);

// The rules in build spec section 3, checked in cents.
// Returns a list of problems (empty when everything adds up).
export function checkNumbers(d) {
  const problems = [];
  const pending = d.current.pending.reduce((sum, p) => sum + cents(p.amount), 0);
  if (cents(d.current.balance) - pending !== cents(d.current.available)) {
    problems.push('balance minus pending does not equal available');
  }
  if (cents(d.payment.amount) - cents(d.current.available) !== cents(d.needed)) {
    problems.push('payment minus available does not equal needed');
  }
  if (cents(d.suggested_move) < cents(d.needed)) {
    problems.push('suggested move is less than needed');
  }
  return problems;
}

// Available in Current after moving `amount` in (Done screen).
export function availableAfter(d, amount) {
  return (cents(d.current.available) + cents(amount)) / 100;
}
