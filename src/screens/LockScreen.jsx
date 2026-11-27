import { AppIcon } from '../components/Icons.jsx';
import { alerts, ui } from '../copy.js';

// Screen 1: lock screen with the S1 push. Tapping the push opens the app.
// (Talk to us on this screen: tapping the push is the route in, decision 17.)
// `pushText` replaces S1 for the backup moments (F, G); `showPush` false hides it.
export default function LockScreen({ data, day, time, onOpen, notice, pushText, showPush = true }) {
  const text = pushText || alerts.S1(data);
  return (
    <section className="lock" aria-label="Lock screen">
      <div className="lock-date">{day}</div>
      <div className="lock-time">{time}</div>

      {notice && (
        <p className="lock-notice" role="status">
          {notice}
        </p>
      )}

      {!notice && showPush && (
      <button type="button" className="push" onClick={onOpen} aria-label={`${ui.pushLabel} ${text}`}>
        <span className="push-head">
          <AppIcon />
          <span className="push-app">{ui.wordmark}</span>
        </span>
        <span className="push-text">{text}</span>
      </button>
      )}
    </section>
  );
}
