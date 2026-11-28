import AppScreen from '../components/AppScreen.jsx';
import { ShieldIcon, TickIcon, TransferStopIcon } from '../components/Icons.jsx';
import { decline, fix48 } from '../copy.js';

// Error screens (decision 48): a status layout with an icon, a short title,
// and what's still true as a pill. The buttons say the rest.
//   E1 transfer fails: Try again (succeeds the second time) / Pay another way / Talk to us
//   E2 Face ID and PIN failed: Talk to us
export default function ErrorScreen({ code, onTryAgain, onPayOther, onTalk, onClose, onBack }) {
  const e1 = code === 'E1';
  return (
    <AppScreen
      onClose={onClose}
      onBack={onBack}
      title={e1 ? fix48.e1Title : fix48.e2Title}
      titleId={`error-${code}`}
      variant="status"
      hero={<span className="status-icon">{e1 ? <TransferStopIcon /> : <ShieldIcon />}</span>}
      footer={
        <>
          {e1 && (
            <>
              <button type="button" className="btn btn-primary" onClick={onTryAgain}>
                {decline.tryAgain}
              </button>
              <button type="button" className="btn btn-secondary" onClick={onPayOther}>
                {decline.payOtherWithCost}
              </button>
            </>
          )}
          <button type="button" className={`btn ${e1 ? 'btn-quiet' : 'btn-primary'}`} onClick={onTalk}>
            {decline.talk}
          </button>
        </>
      }
    >
      <p className="pill-row">
        <span className="pill pill-safe">
          <TickIcon /> {fix48.noMoneyMoved}
        </span>
      </p>
      {!e1 && <p className="body-text">{fix48.e2Body}</p>}
    </AppScreen>
  );
}
