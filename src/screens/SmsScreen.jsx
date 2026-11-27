import { useEffect, useRef } from 'react';
import { alerts, EXAMPLES, ui } from '../copy.js';
import { Logo } from '../components/Icons.jsx';

// Screen 7: SMS-only (no app, or push off). Script S2, word for word.
// The secure link opens the decline screen; the number in the message is the
// "Talk to us" route here (decision 17).
export default function SmsScreen({ data, onLink }) {
  const text = alerts.S2(data);
  const [before, after] = text.split(EXAMPLES.link);
  const ref = useRef(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <section className="sms" aria-labelledby="sms-from">
      <header className="sms-header">
        <Logo size={48} className="sms-avatar" />
        <h1 id="sms-from" className="sms-from" tabIndex={-1} ref={ref}>
          {ui.smsFrom}
        </h1>
      </header>
      <div className="sms-thread">
        <p className="sms-bubble">
          {before}
          <button type="button" className="sms-link" onClick={onLink}>
            {EXAMPLES.link}
          </button>
          {after}
        </p>
      </div>
    </section>
  );
}
