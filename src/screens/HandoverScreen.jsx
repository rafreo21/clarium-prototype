import AppScreen from '../components/AppScreen.jsx';
import { decline, handover } from '../copy.js';

// Screen 9 (basic version for step 2, so Talk to us goes somewhere real):
// the handover text and the safe options that still work. Step 3 adds the
// chat context it passes on.
export default function HandoverScreen({ data, onMove, onPayOther, onBack }) {
  return (
    <AppScreen title={decline.talk} titleId="handover-title" onBack={onBack}>
      <p className="body-text" role="status">
        {handover.text}
      </p>
      <div className="actions">
        <button type="button" className="btn btn-primary" onClick={onMove}>
          {decline.primary(data)}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onPayOther}>
          {decline.payOther}
        </button>
      </div>
    </AppScreen>
  );
}
