import { useEffect, useState } from 'react';
import AppScreen from '../components/AppScreen.jsx';
import { SubtleNumber, SuccessCheck } from '../components/Motion.jsx';
import { eur } from '../format.js';
import AlertOffer from '../components/AlertOffer.jsx';
import { decline, done } from '../copy.js';

// Screen 3 (Done), with the after-the-win alert offer below it.
// Success is the hero: a large tick, "€25 moved." large, then the next step at
// the till. The balance card carries Undo as a link on its right, for 10
// minutes only. Done is the main button, where Move €25 was on screen 2
// (decision 61). The bank can't finish the purchase: Ama taps her card again.
export default function DoneScreen({ amount, available, availableBefore, viaOverdraft, showOffer, offerAnswered, headsUp, onHeadsUp, onOffer, onUndo, undoUntil, onDone, onTalk, onClose }) {
  const title = viaOverdraft ? done.overdraft(amount).split('. ')[0] + '.' : done.title(amount).split('. ')[0] + '.';
  // Undo is offered for 10 minutes; then the link goes.
  const [canUndo, setCanUndo] = useState(() => !viaOverdraft && (undoUntil == null || Date.now() < undoUntil));
  useEffect(() => {
    if (!canUndo || undoUntil == null) return undefined;
    const t = setTimeout(() => setCanUndo(false), Math.max(0, undoUntil - Date.now()));
    return () => clearTimeout(t);
  }, [canUndo, undoUntil]);
  const undoLink = canUndo && (
    <button type="button" className="btn-link undo-link" onClick={onUndo} aria-label={done.undoName(amount)}>
      {done.undoLink}
    </button>
  );

  return (
    <AppScreen
      onClose={onClose}
      title={title}
      titleId="done-title"
      variant="hero"
      hero={
        <div className="done-check" aria-hidden="true">
          <SuccessCheck size={88} />
        </div>
      }
      footer={
        <>
          <button type="button" className="btn btn-primary" onClick={onDone}>
            {done.doneButton}
          </button>
          <button type="button" className="btn btn-quiet" onClick={onTalk}>
            {decline.talk}
          </button>
        </>
      }
    >
      <p className="hero-line">{done.tapAgain}</p>
      {available != null ? (
        <div className="available-card available-row">
          {/* "Available in Current: €43.20": the figure changes from the balance at the decline (number subtle change) */}
          <span>
            {done.available(available).replace(eur(available), '')}
            <SubtleNumber from={eur(availableBefore ?? available)} to={eur(available)} />
          </span>
          {undoLink}
        </div>
      ) : (
        undoLink && <div className="available-row available-row-bare">{undoLink}</div>
      )}
      {showOffer && <AlertOffer variant="afterWin" answered={offerAnswered} on={headsUp} onAnswer={onOffer} onToggle={onHeadsUp} />}
    </AppScreen>
  );
}
