import { alertOffer, settings } from '../copy.js';
import { SwitchTrack } from './Motion.jsx';

// Screen 6: "Want a heads-up when your balance gets low?" Asked once in total
// (one flag shared with the offer after Pay another way, decision 5).
// Once she answers, the same card becomes a switch showing what she chose
// (Yes: on, Not now: off), so she can see it and change her mind at any time,
// here or in Settings (decision 39).
export default function AlertOffer({ variant, answered, on, onAnswer, onToggle }) {
  if (answered) return <HeadsUpSwitch on={on} onToggle={onToggle} className="offer" />;
  const question = variant === 'afterPayOther' ? alertOffer.afterPayOther : alertOffer.afterWin;
  return (
    <div className="offer" role="group" aria-labelledby="offer-q">
      <p id="offer-q" className="offer-q">
        {question}
      </p>
      <div className="offer-actions">
        <button type="button" className="btn btn-secondary btn-small" onClick={() => onAnswer(true)}>
          {alertOffer.yes}
        </button>
        <button type="button" className="btn btn-quiet btn-small" onClick={() => onAnswer(false)}>
          {alertOffer.notNow}
        </button>
      </div>
    </div>
  );
}

// The low-balance heads-up as a switch (after the answer, and in Settings).
export function HeadsUpSwitch({ on, onToggle, className = 'setting-row' }) {
  return (
    <div className={`${className} headsup-row`}>
      <span id="headsup-label" className="setting-label">
        {alertOffer.switchLabel}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby="headsup-label"
        className="switch"
        onClick={() => onToggle(!on)}
      >
        <SwitchTrack on={on} />
        <span className="switch-text">{on ? settings.on : settings.off}</span>
      </button>
    </div>
  );
}
