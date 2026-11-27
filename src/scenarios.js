// Demo panel scenarios (build spec section 7). One place for every setup.
// Each scenario starts the prototype fresh: new data, new event log.
//
//   start          first screen: 'lock' | 'decline' | 'sms'
//   setup(d)       changes to a fresh copy of the data object
//   chat           messages sent automatically, one after another, in the chat
//   transferFails  the first transfer fails (E1); Try again succeeds
//   faceIdFails    Face ID fails once, then the PIN screen (E2 after 3 wrong PINs)
//   reasonUnknown  the decline reason isn't stated (E4, script S3)

export const DEMO_PIN = '1234';

export const SCENARIOS = [
  { key: '1', name: 'Happy path', start: 'lock' },
  {
    key: '2',
    name: 'Credit only',
    start: 'lock',
    setup: (d) => {
      d.savings.balance = 0;
    },
  },
  { key: '3', name: '"Why? I have money!"', start: 'decline', chat: ['Why? I have money!'] },
  { key: '4', name: '"I didn\'t make this"', start: 'decline', chat: ["I didn't make this payment"] },
  { key: '5', name: 'AI unsure', start: 'decline', chat: ['hmm', 'what does that mean'] },
  { key: '6', name: 'Transfer fails', start: 'lock', transferFails: true },
  { key: '7', name: 'Face ID fails', start: 'lock', faceIdFails: true },
  { key: '8', name: 'Reason not stated', start: 'lock', reasonUnknown: true },
  { key: '9', name: 'SMS-only', start: 'sms' },
  { key: '0', name: 'Reset', start: 'lock', reset: true },
  // Optional scenarios (decision 44), keys H and I
  {
    key: 'H',
    name: 'Gambling block',
    start: 'decline',
    extra: true,
    gamblingBlock: true,
    setup: (d) => {
      d.payment.merchant = 'Online casino';
    },
  },
  { key: 'I', name: 'Repeated shortfalls', start: 'lock', extra: true, repeatedShortfalls: true },
  // Backup moments (build spec 9b), keys F and G
  { key: 'F', name: 'Suspected fraud block', start: 'fpush', backup: true },
  { key: 'G', name: 'Delegated recovery', start: 'goffer', backup: true },
];

export const scenarioByKey = (k) => SCENARIOS.find((s) => s.key === String(k).toUpperCase()) || SCENARIOS[0];
