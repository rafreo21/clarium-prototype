import AppScreen from '../components/AppScreen.jsx';
import AlertOffer from '../components/AlertOffer.jsx';
import { CardIcon } from '../components/Icons.jsx';
import { decline, fix48, trust } from '../copy.js';

// Pay another way (button on the decline screen): the C5 line and the alert
// offer (decision 13). Nothing else to do here.
export default function PayOtherScreen({ data, showOffer, offerAnswered, headsUp, onHeadsUp, onOffer, onBack, onClose, onTalk }) {
  return (
    <AppScreen
      title={fix48.payOtherTitle}
      titleId="payother-title"
      variant="status"
      hero={
        <span className="status-icon" aria-hidden="true">
          <CardIcon size={32} />
        </span>
      }
      onBack={onBack}
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-quiet" onClick={onTalk}>
          {decline.talk}
        </button>
      }
    >
      <p className="body-text">{trust.notCharged(data)}</p>
      {showOffer && <AlertOffer variant="afterPayOther" answered={offerAnswered} on={headsUp} onAnswer={onOffer} onToggle={onHeadsUp} />}
    </AppScreen>
  );
}
