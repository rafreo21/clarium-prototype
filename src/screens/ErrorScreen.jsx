import AppScreen from '../components/AppScreen.jsx';
import { decline, errors } from '../copy.js';

// Error screens. The script line is used word for word: its first sentence is
// the heading, the rest is the body.
//   E1 transfer fails: Try again (succeeds the second time) / Pay another way / Talk to us
//   E2 Face ID and PIN failed: Talk to us
const split = (line) => {
  const i = line.indexOf('. ');
  return [line.slice(0, i + 1), line.slice(i + 2)];
};

export default function ErrorScreen({ code, onTryAgain, onPayOther, onTalk }) {
  const [title, body] = split(errors[code]);
  return (
    <AppScreen
      title={title}
      titleId={`error-${code}`}
      footer={
        <>
        {code === 'E1' && (
          <>
            <button type="button" className="btn btn-primary" onClick={onTryAgain}>
              {decline.tryAgain}
            </button>
            <button type="button" className="btn btn-secondary" onClick={onPayOther}>
              {decline.payOther}
            </button>
          </>
        )}
          <button type="button" className={`btn ${code === 'E2' ? 'btn-primary' : 'btn-quiet'}`} onClick={onTalk}>
            {decline.talk}
          </button>
        </>
      }
    >
      <p className="body-text">{body}</p>
    </AppScreen>
  );
}
