import { useEffect, useRef, useState } from 'react';
import { decline, otherReasons, ui } from '../copy.js';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

// Face ID fallback (E2): enter the PIN. Each wrong PIN is reported; after the
// third, the app pauses and offers a person. The only shake in the app will
// be on this field (step 6).
export default function PinScreen({ pin, onOk, onWrong, onTalk }) {
  const [entry, setEntry] = useState('');
  const [wrong, setWrong] = useState(false);
  const ref = useRef(null);
  useEffect(() => ref.current?.focus(), []);

  const press = (k) => {
    if (k === 'del') {
      setEntry((e) => e.slice(0, -1));
      return;
    }
    const next = (entry + k).slice(0, 4);
    setEntry(next);
    setWrong(false);
    if (next.length === 4) {
      if (next === pin) onOk();
      else {
        setWrong(true);
        setEntry('');
        onWrong();
      }
    }
  };

  // Typing digits works too (keyboard).
  useEffect(() => {
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <section className="pin" aria-labelledby="pin-title">
      <h1 id="pin-title" className="pin-title" tabIndex={-1} ref={ref}>
        {ui.enterPin}
      </h1>
      <div className={`pin-dots${wrong ? ' is-error' : ''}`} role="status" aria-label={ui.pinEntered(entry.length)}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`pin-dot${i < entry.length ? ' is-filled' : ''}`} aria-hidden="true" />
        ))}
      </div>
      <p className="pin-message" role="alert">
        {wrong ? otherReasons.wrongPin.line() : ''}
      </p>
      <div className="pin-pad">
        {KEYS.map((k, i) =>
          k === '' ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              type="button"
              className="pin-key"
              onClick={() => press(k)}
              aria-label={k === 'del' ? ui.deleteDigit : k}
            >
              {k === 'del' ? '⌫' : k}
            </button>
          )
        )}
      </div>
      <button type="button" className="btn btn-quiet pin-talk" onClick={onTalk}>
        {decline.talk}
      </button>
    </section>
  );
}
