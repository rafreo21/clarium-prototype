import { useEffect, useRef } from 'react';
import { alerts, ui } from '../copy.js';
import { Logo } from '../components/Icons.jsx';

// Screen 7: SMS-only (no app, or push off). Script S2, word for word. No link
// in the text (scam texts copy links). "Open Clarium" under the message stands
// in for her opening the app; the number in the message is the "Talk to us"
// route here (decision 17).
export default function SmsScreen({ data, onLink }) {
  const text = alerts.S2(data);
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
        <p className="sms-bubble">{text}</p>
      </div>
      <div className="sms-open">
        <button type="button" className="btn btn-secondary" onClick={onLink}>
          <Logo size={24} />
          {ui.openApp}
        </button>
      </div>
    </section>
  );
}
