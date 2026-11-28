import AppScreen from '../components/AppScreen.jsx';
import { SubtleNumber, SuccessCheck } from '../components/Motion.jsx';
import { eur } from '../format.js';
import AlertOffer from '../components/AlertOffer.jsx';
import ButtonWithNote from '../components/ButtonWithNote.jsx';
import { decline, done, fix48 } from '../copy.js';

const split = (line) => {
  const i = line.indexOf('. ');
  return [line.slice(0, i + 1), line.slice(i + 2)];
};

// Screen 5 (Done) with screen 6 (the after-the-win alert offer) below it.
// Success is the hero: a large tick, "€25 moved." large, the line under it,
// then what's available now. Undo sits at the bottom, in thumb reach.
// The bank can't finish the purchase: Ama tries her card again at the till.
export default function DoneScreen({ amount, available, availableBefore, viaOverdraft, showOffer, offerAnswered, headsUp, onHeadsUp, onOffer, onUndo, onTalk, onClose }) {
  // "Undo this move (available for 10 minutes)": the label on the button, the
  // time limit as its caption, so the button stays on one line.
  const cut = done.undo.indexOf(' (');
  const [undoLabel, undoNote] = [done.undo.slice(0, cut), fix48.undoNote];
  const [title, line] = split(viaOverdraft ? done.overdraft(amount) : done.title(amount));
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
          {!viaOverdraft && (
            <ButtonWithNote className="btn-secondary" onClick={onUndo} label={undoLabel} note={undoNote} />
          )}
          <button type="button" className="btn btn-quiet" onClick={onTalk}>
            {decline.talk}
          </button>
        </>
      }
    >
      <p className="hero-line">{line}</p>
      {available != null && (
        <p className="available-card">
          {/* "Available in Current: €43.20": the figure changes from the balance at the decline (number subtle change) */}
          {done.available(available).replace(eur(available), '')}
          <SubtleNumber from={eur(availableBefore ?? available)} to={eur(available)} />
        </p>
      )}
      {showOffer && <AlertOffer variant="afterWin" answered={offerAnswered} on={headsUp} onAnswer={onOffer} onToggle={onHeadsUp} />}
    </AppScreen>
  );
}
