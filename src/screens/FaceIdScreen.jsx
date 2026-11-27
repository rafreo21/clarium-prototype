import { useEffect, useState } from 'react';
import { CheckCircleIcon, FaceIdIcon } from '../components/Icons.jsx';
import { decline, ui } from '../copy.js';

export const SCAN_MS = 1000; // build spec: simulated scan, about 1 second
const SUCCESS_MS = 400; // brief look at the success state before Done

// Screen 4: simulated Face ID. About 1 second, then success.
export default function FaceIdScreen({ onSuccess, onTalk }) {
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setOk(true), SCAN_MS);
    const t2 = setTimeout(onSuccess, SCAN_MS + SUCCESS_MS);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // onSuccess is stable for one scan
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="faceid" aria-label={ui.faceId}>
      <div className={`faceid-glyph${ok ? ' is-ok' : ''}`}>
        {ok ? <CheckCircleIcon size={72} /> : <FaceIdIcon />}
      </div>
      <p className="faceid-label" role="status">
        <span aria-hidden="true">{ui.faceId}</span>
        <span className="visually-hidden">{ok ? ui.confirmed : ui.scanning}</span>
      </p>
      <button type="button" className="btn btn-quiet faceid-talk" onClick={onTalk}>
        {decline.talk}
      </button>
    </section>
  );
}
