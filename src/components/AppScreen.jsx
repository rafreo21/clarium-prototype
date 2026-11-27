import { useEffect, useRef } from 'react';
import { BackIcon, SettingsIcon } from './Icons.jsx';
import { ui } from '../copy.js';

// One in-app screen: word mark header, optional Back, a heading that takes
// focus when the screen opens, then the screen's content. `footer` holds the
// actions: pinned to the bottom, in thumb reach, above the home indicator.
export default function AppScreen({ title, titleId, onBack, onSettings, children, footer, hero, variant, label, inert }) {
  const headingRef = useRef(null);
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
        <span className="wordmark">{ui.wordmark}</span>
        {onSettings ? (
          <button type="button" className="icon-button" onClick={onSettings} aria-label={ui.settings}>
            <SettingsIcon />
          </button>
        ) : (
          <span className="icon-button-spacer" aria-hidden="true" />
        )}
      </header>
      <div className={`app-body${variant ? ` app-body--${variant}` : ''}`}>
        {hero}
        {title && (
          <h1 id={titleId} className={`title${variant ? ` title--${variant}` : ''}`} tabIndex={-1} ref={headingRef}>
            {title}
          </h1>
        )}
        {children}
      </div>
      {footer && <div className="app-footer actions">{footer}</div>}
    </section>
  );
}
