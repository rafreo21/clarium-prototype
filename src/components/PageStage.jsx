import { useLayoutEffect, useRef, useState } from 'react';
import { cssMs } from './Motion.jsx';

// Page side-by-side (08) between screens. The outgoing screen is a static,
// inert snapshot of its last frame (plain HTML, no React), so nothing on it
// can run again while it slides out (Face ID never scans twice). Forward: the
// old page leaves left, the new one comes in from the right; back: reversed.
//
//   screenKey  changes when the screen changes
//   back       true when this change is a step back (Back, Undo)
//   inert      the live page can't be used (an overlay is on top)
export default function PageStage({ screenKey, back, inert, children }) {
  const stageRef = useRef(null);
  const liveRef = useRef(null);
  const lastHtml = useRef('');
  const lastKey = useRef(screenKey);
  const [out, setOut] = useState(null); // { html, id, n }
  const liveId = out ? (out.id === '1' ? '2' : '1') : back ? '1' : '2';

  // The screen changed: keep the last frame of the old one as a snapshot.
  useLayoutEffect(() => {
    if (lastKey.current === screenKey) return;
    lastKey.current = screenKey;
    // Snapshot without ids, so nothing in it clashes with the live page.
    const html = lastHtml.current.replace(/\s(id|for|aria-labelledby|aria-describedby)="[^"]*"/g, '');
    setOut((o) => ({ html, id: back ? '2' : '1', n: (o?.n || 0) + 1 }));
  }, [screenKey, back]);

  // Run the slide: show the old page, flush, then flip to the new one.
  useLayoutEffect(() => {
    if (!out) return undefined;
    const stage = stageRef.current;
    stage.setAttribute('data-page', out.id);
    void stage.offsetWidth; // flush the starting positions
    stage.setAttribute('data-page', out.id === '1' ? '2' : '1');
    const t = setTimeout(() => setOut(null), Math.max(cssMs('--page-slide-dur', 250), cssMs('--page-fade-dur', 250)) + 30);
    return () => clearTimeout(t);
  }, [out?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  // After every commit, remember how the live page looks right now.
  useLayoutEffect(() => {
    if (liveRef.current) lastHtml.current = liveRef.current.innerHTML;
  });

  return (
    <div className="t-page-slide page-stage" ref={stageRef} data-page={liveId}>
      {out && (
        <div
          key={`out-${out.n}`}
          className="t-page page"
          data-page-id={out.id}
          aria-hidden="true"
          inert=""
          dangerouslySetInnerHTML={{ __html: out.html }}
        />
      )}
      <div className="t-page page" data-page-id={liveId} ref={liveRef} inert={inert ? '' : undefined}>
        {children}
      </div>
    </div>
  );
}
