import AppScreen from '../components/AppScreen.jsx';
import { CheckCircleIcon } from '../components/Icons.jsx';
import AlertOffer from '../components/AlertOffer.jsx';
import ButtonWithNote from '../components/ButtonWithNote.jsx';
import { decline, done } from '../copy.js';

const split = (line) => {
  const i = line.indexOf('. ');
  return [line.slice(0, i + 1), line.slice(i + 2)];
};

// Screen 5 (Done) with screen 6 (the after-the-win alert offer) below it.
// Success is the hero: a large tick, "€25 moved." large, the line under it,
// then what's available now. Undo sits at the bottom, in thumb reach.
// The bank can't finish the purchase: Ama tries her card again at the till.
export default function DoneScreen({ amount, available, viaOverdraft, showOffer, onOffer, onUndo, onTalk }) {
  // "Undo this move (available for 10 minutes)": the label on the button, the
  // time limit as its caption, so the button stays on one line.
  const cut = done.undo.indexOf(' (');
  const [undoLabel, undoNote] = [done.undo.slice(0, cut), done.undo.slice(cut + 1)];
  const [title, line] = split(viaOverdraft ? done.overdraft(amount) : done.title(amount));
  return (
    <AppScreen
      title={title}
      titleId="done-title"
      variant="hero"
      hero={
        <div className="done-check" aria-hidden="true">
          <CheckCircleIcon size={88} />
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
      {available != null && <p className="available-card">{done.available(available)}</p>}
      {showOffer && <AlertOffer variant="afterWin" onAnswer={onOffer} />}
    </AppScreen>
  );
}
