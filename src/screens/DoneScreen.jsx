import AppScreen from '../components/AppScreen.jsx';
import { CheckCircleIcon } from '../components/Icons.jsx';
import AlertOffer from '../components/AlertOffer.jsx';
import { decline, done } from '../copy.js';

// Screen 5 (Done) with screen 6 (the after-the-win alert offer) below it.
// The bank can't finish the purchase: Ama tries her card again at the till.
export default function DoneScreen({ amount, available, viaOverdraft, showOffer, onOffer, onUndo, onTalk }) {
  const title = viaOverdraft ? done.overdraft(amount) : done.title(amount);
  return (
    <AppScreen title={title} titleId="done-title">
      <div className="done-check" aria-hidden="true">
        <CheckCircleIcon />
      </div>
      {available != null && <p className="available-line">{done.available(available)}</p>}

      <div className="actions">
        {!viaOverdraft && (
          <button type="button" className="btn btn-secondary" onClick={onUndo}>
            {done.undo}
          </button>
        )}
        <button type="button" className="btn btn-quiet" onClick={onTalk}>
          {decline.talk}
        </button>
      </div>

      {showOffer && <AlertOffer variant="afterWin" onAnswer={onOffer} />}
    </AppScreen>
  );
}
