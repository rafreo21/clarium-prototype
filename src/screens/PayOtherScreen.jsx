import AppScreen from '../components/AppScreen.jsx';
import AlertOffer from '../components/AlertOffer.jsx';
import { chat, decline } from '../copy.js';

// Pay another way (button on the decline screen): the C5 line and the alert
// offer (decision 13). Nothing else to do here.
export default function PayOtherScreen({ showOffer, offerAnswered, headsUp, onHeadsUp, onOffer, onBack, onTalk }) {
  return (
    <AppScreen
      title={chat.C5}
      titleId="payother-title"
      onBack={onBack}
      footer={
        <button type="button" className="btn btn-quiet" onClick={onTalk}>
          {decline.talk}
        </button>
      }
    >
      {showOffer && <AlertOffer variant="afterPayOther" answered={offerAnswered} on={headsUp} onAnswer={onOffer} onToggle={onHeadsUp} />}
    </AppScreen>
  );
}
