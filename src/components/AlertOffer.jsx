import { alertOffer } from '../copy.js';

// Screen 6: "Want a heads-up when your balance gets low?" Asked once in total
// (one flag shared with the offer after Pay another way, decision 5).
export default function AlertOffer({ variant, onAnswer }) {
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
