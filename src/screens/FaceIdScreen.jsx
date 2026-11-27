import { useEffect, useRef, useState } from 'react';
import { CloseIcon, FaceIdIcon } from '../components/Icons.jsx';
import { SuccessCheck, useOpened } from '../components/Motion.jsx';
import { decline, ui } from '../copy.js';

export const SCAN_MS = 1000; // build spec: simulated scan, about 1 second
const SUCCESS_MS = 400; // brief look at the success state before Done

// Screen 4: simulated Face ID, as an overlay on the screen that asked for it
// (Confirm stays underneath, so its button can say what happens next).
// About 1 second, then success. With `fail` (scenario 7) it doesn't
// recognise her, then goes to the PIN. The scan card rises in like a toast.
export default function FaceIdScreen({ onSuccess, onFail, fail = false, onTalk }) {
  const [ok, setOk] = useState(false);
  const [failed, setFailed] = useState(false);
  const hudRef = useRef(null);
  const open = useOpened(hudRef);

  useEffect(() => {
    const t1 = setTimeout(() => (fail ? setFailed(true) : setOk(true)), SCAN_MS);
    const t2 = setTimeout(fail ? onFail : onSuccess, SCAN_MS + (fail ? 700 : SUCCESS_MS));
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // onSuccess is stable for one scan
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="faceid" aria-label={ui.faceId} role="dialog" aria-modal="true">
      <div ref={hudRef} className={`faceid-hud t-toast${open ? ' is-open' : ''}`}>
        <div className={`faceid-glyph${ok ? ' is-ok' : ''}${failed ? ' is-fail' : ''}`}>
          {ok ? <SuccessCheck size={72} /> : failed ? <CloseIcon /> : <FaceIdIcon />}
        </div>
        <p className="faceid-label" role="status">
          <span aria-hidden="true">{ui.faceId}</span>
          <span className="visually-hidden">{ok ? ui.confirmed : failed ? ui.faceIdFailed : ui.scanning}</span>
        </p>
      </div>
      <button type="button" className="btn btn-quiet faceid-talk" onClick={onTalk}>
        {decline.talk}
      </button>
    </section>
  );
}
