import { AppIcon } from '../components/Icons.jsx';
import { alerts, ui } from '../copy.js';

// Screen 1: lock screen with the S1 push. Tapping the push opens the app.
// (Talk to us on this screen: tapping the push is the route in, decision 17.)
export default function LockScreen({ data, day, time, onOpen, notice }) {
  return (
    <section className="lock" aria-label="Lock screen">
      <div className="lock-date">{day}</div>
      <div className="lock-time">{time}</div>

      {notice && (
        <p className="lock-notice" role="status">
          {notice}
        </p>
      )}

      {!notice && (
      <button type="button" className="push" onClick={onOpen} aria-label={`${ui.pushLabel} ${alerts.S1(data)}`}>
        <span className="push-head">
          <AppIcon />
          <span className="push-app">{ui.wordmark}</span>
        </span>
        <span className="push-text">{alerts.S1(data)}</span>
      </button>
      )}
    </section>
  );
}
