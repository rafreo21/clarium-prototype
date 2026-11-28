import { useEffect, useRef } from 'react';
import { BackIcon, CloseIcon, Logo, SettingsIcon } from './Icons.jsx';
import { useOpened } from './Motion.jsx';
import { ui } from '../copy.js';

// Navigation (decision 54): Back (top left) goes one step back; Close (top
// right) ends a finished flow.
// One in-app screen: word mark header, optional Back, a heading that takes
// focus when the screen opens, then the screen's content. `footer` holds the
// actions: pinned to the bottom, in thumb reach, above the home indicator.
export default function AppScreen({ title, titleId, onBack, onClose, onSettings, children, footer, hero, variant, reveal, label, inert }) {
  const headingRef = useRef(null);
  // Texts reveal (18): with `reveal`, the title lands first, then the lines
  // marked .t-stagger-line--2 (the numbers) a moment later.
  const bodyRef = useRef(null);
  const shown = useOpened(bodyRef);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section className="app" aria-labelledby={titleId} aria-label={label} inert={inert ? '' : undefined}>
      <header className="app-header">
        {onBack ? (
          <button type="button" className="icon-button" onClick={onBack} aria-label={ui.back}>
            <BackIcon />
          </button>
        ) : (
          <span className="icon-button-spacer" aria-hidden="true" />
        )}
        <span className="wordmark">
          <Logo size={24} />
          {ui.wordmark}
        </span>
        {onClose ? (
          <button type="button" className="icon-button" onClick={onClose} aria-label={ui.close}>
            <CloseIcon />
          </button>
        ) : onSettings ? (
          <button type="button" className="icon-button" onClick={onSettings} aria-label={ui.settings}>
            <SettingsIcon />
          </button>
        ) : (
          <span className="icon-button-spacer" aria-hidden="true" />
        )}
      </header>
      <div
        ref={bodyRef}
        className={`app-body${variant ? ` app-body--${variant}` : ''}${reveal ? ` t-stagger${shown ? ' is-shown' : ''}` : ''}`}
      >
        {hero}
        {title && (
          <h1 id={titleId} className={`title${variant ? ` title--${variant}` : ''}${reveal ? ' t-stagger-line t-stagger-line--1' : ''}`} tabIndex={-1} ref={headingRef}>
            {title}
          </h1>
        )}
        {children}
      </div>
      {footer && <div className="app-footer actions">{footer}</div>}
    </section>
  );
}
