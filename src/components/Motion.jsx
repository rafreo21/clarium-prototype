import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CheckCircleIcon } from './Icons.jsx';

// Small React wrappers around the transitions.dev snippets in
// src/transitions.css. Each one follows the snippet's own orchestration
// (classes, reflow, timings read from the CSS variables), so the durations
// stay in sync with src/motion.css.

export const cssMs = (name, fallback) => {
  if (typeof window === 'undefined') return fallback;
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isFinite(v) ? v : fallback;
};

// True one frame after mount, after a forced reflow: lets an element mount in
// its "closed" state and then transition to "open" (toast, panel, banner,
// accordion).
export function useOpened(ref) {
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    void ref.current?.offsetWidth; // flush the closed state
    setOpen(true);
  }, [ref]);
  return open;
}

// Text states swap (04): the old text exits up, the new one enters from below.
export function SwapText({ text, className = '' }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (text === shown) return undefined;
    const el = ref.current;
    const dur = cssMs('--text-swap-dur', 150);
    el.classList.add('is-exit');
    const t = setTimeout(() => {
      setShown(text);
      el.classList.remove('is-exit');
      el.classList.add('is-enter-start');
      void el.offsetHeight; // force reflow so the next change transitions
      el.classList.remove('is-enter-start');
    }, dur);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span ref={ref} className={`t-text-swap ${className}`}>
      {shown}
    </span>
  );
}

// Number pop-in (02) for the stepper amount: only the characters that changed
// swap; the old digit leaves upward. Bounce is tuned out in motion.css. Once
// the swap is over, the old digits are removed so only the new figure is left.
export function PopNumber({ text }) {
  const ref = useRef(null);
  const [state, setState] = useState({ old: text, text, settled: true });
  if (state.text !== text) setState({ old: state.text, text, settled: false });
  const { old, settled } = state;
  useLayoutEffect(() => {
    if (settled) return undefined;
    const g = ref.current;
    g.classList.remove('is-animating');
    void g.offsetHeight; // force reflow
    g.classList.add('is-animating');
    const t = setTimeout(
      () => setState((st) => (st.text === text ? { ...st, settled: true } : st)),
      cssMs('--digit-dur', 300) + cssMs('--digit-stagger', 40) * 2 + cssMs('--digit-enter-delay', 0)
    );
    return () => clearTimeout(t);
  }, [text, settled]);
  if (settled) {
    return (
      <span ref={ref} className="t-digit-group">
        {text}
      </span>
    );
  }
  let same = 0;
  while (same < old.length && same < text.length && old[same] === text[same]) same++;
  return (
    <span ref={ref} className="t-digit-group">
      {[...text].map((ch, i) => {
        if (settled || i < same || !/\d/.test(ch)) {
          return (
            <span key={`${i}-${ch}`} className="t-digit" data-same="">
              {ch}
            </span>
          );
        }
        const fromEnd = text.length - 1 - i;
        const oldCh = old[old.length - (text.length - i)];
        return (
          <span
            key={`${i}-${ch}-${text}`}
            className="t-digit-slot"
            data-stagger={fromEnd === 1 ? '1' : fromEnd === 0 ? '2' : undefined}
          >
            {oldCh && /\d/.test(oldCh) && (
              <span className="t-digit-old" aria-hidden="true">
                {oldCh}
              </span>
            )}
            <span className="t-digit">{ch}</span>
          </span>
        );
      })}
    </span>
  );
}

// Number subtle change (36): Available in Current, from the balance at the
// decline to the balance now. The old digits are removed once they've gone,
// so the text on screen is only ever the new figure after the change.
export function SubtleNumber({ from, to }) {
  const ref = useRef(null);
  const [done, setDone] = useState(from === to);
  useLayoutEffect(() => {
    if (done) return undefined;
    const el = ref.current;
    el.classList.remove('is-animating');
    void el.offsetHeight; // force reflow
    el.classList.add('is-animating');
    const t = setTimeout(() => setDone(true), cssMs('--subtle-dur', 300));
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const sameLength = from.length === to.length;
  // Settled: plain text, so the figure reads (and copies) as one word.
  if (done) return <span className="t-subtle-number">{to}</span>;
  return (
    <span ref={ref} className="t-subtle-number" style={{ '--subtle-dir': 1 }}>
      {[...to].map((ch, i) =>
        done || (sameLength && from[i] === ch) ? (
          <span key={i}>{ch}</span>
        ) : (
          <span key={i} className="t-subtle-slot">
            {sameLength && (
              <span className="t-subtle-old" aria-hidden="true">
                {from[i]}
              </span>
            )}
            <span className="t-subtle-new">{ch}</span>
          </span>
        )
      )}
    </span>
  );
}

// Success check (10): Done and the Face ID success. Appears once on mount.
export function SuccessCheck({ size }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    el.setAttribute('data-state', 'out');
    void el.offsetWidth; // force reflow so the keyframes start from 0
    el.setAttribute('data-state', 'in');
  }, []);
  return (
    <span ref={ref} className="t-success-check" data-state="out" aria-hidden="true">
      <CheckCircleIcon size={size} />
    </span>
  );
}

// Streaming text (30): each word resolves in turn, one every --stream-gap.
// The words are all in the DOM from the start (screen readers get the whole
// reply at once); only their opacity changes.
export function StreamText({ text }) {
  const ref = useRef(null);
  const words = text.split(/\s+/);
  useLayoutEffect(() => {
    const spans = [...ref.current.querySelectorAll('.t-stream-w')];
    const gap = cssMs('--stream-gap', 60);
    const timers = [];
    spans.forEach((s, n) => timers.push(setTimeout(() => s.classList.add('is-in'), n * gap)));
    return () => timers.forEach(clearTimeout);
  }, [text]);
  return (
    <p ref={ref} className="t-stream">
      {words.map((w, i) => (
        <span key={i}>
          <span className="t-stream-w">{w}</span>
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </p>
  );
}

// Thinking states (28): the status line shimmers while it holds, and swaps
// (old line up, new one in from below) when the assistant reads the next thing.
export function ThinkingLine({ text, longest }) {
  const boxRef = useRef(null);
  const [lines, setLines] = useState([{ id: 0, text, state: '' }]);
  const idRef = useRef(0);
  useEffect(() => {
    if (lines[lines.length - 1].text === text) return undefined;
    const id = ++idRef.current;
    setLines((ls) => [...ls.map((l) => ({ ...l, state: 'is-exit' })), { id, text, state: 'is-enter-start' }]);
    const gap = cssMs('--think-gap', 50);
    const swap = cssMs('--think-swap', 150);
    const t1 = setTimeout(() => {
      void boxRef.current?.offsetWidth; // flush the enter-start rest state
      setLines((ls) => ls.map((l) => (l.id === id ? { ...l, state: '' } : l)));
    }, gap);
    const t2 = setTimeout(() => setLines((ls) => ls.filter((l) => l.id === id)), swap + gap);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span ref={boxRef} className="t-think">
      <span className="t-think-sizer" aria-hidden="true">
        {longest}
      </span>
      {lines.map((l) => (
        <span
          key={l.id}
          className={`t-think-text ${l.state}`}
          data-text={l.text}
          aria-hidden={l.text !== text ? 'true' : undefined}
        >
          {l.text}
        </span>
      ))}
    </span>
  );
}

// Icon swap (09): card → lock when the card is frozen. Starts on the card,
// swaps once the screen is up, so the change of state is obvious.
export function CardToLock({ label, card, lock }) {
  const [state, setState] = useState('a');
  useEffect(() => {
    const t = setTimeout(() => setState('b'), cssMs('--icon-swap-dur', 250));
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="frozen-card" role="img" aria-label={label}>
      <div className="t-icon-swap" data-state={state}>
        <span className="t-icon" data-icon="a">
          {card}
        </span>
        <span className="t-icon" data-icon="b">
          {lock}
        </span>
      </div>
    </div>
  );
}

// Toggle (27): the switch track and thumb. `.is-init` only after the first
// change, so the "off" keyframes don't play when the screen opens.
export function SwitchTrack({ on }) {
  const first = useRef(on);
  const init = first.current !== on || first.changed;
  if (init) first.changed = true;
  return (
    <span className={`switch-thumb t-toggle${init ? ' is-init' : ''}`} data-on={String(on)} aria-hidden="true">
      <span className="t-toggle-thumb switch-knob" />
    </span>
  );
}

// Banner stacking (32) for the E3 offline banner: one banner, rising in.
export function OfflineBanner({ text }) {
  const ref = useRef(null);
  const [enter, setEnter] = useState(true);
  useLayoutEffect(() => {
    void ref.current.offsetWidth; // flush the pre-open rest state
    setEnter(false);
  }, []);
  return (
    <div className="t-stack offline-stack">
      <p ref={ref} className={`t-stack-banner offline-banner${enter ? ' is-enter' : ''}`} data-depth="0" role="status">
        {text}
      </p>
    </div>
  );
}
